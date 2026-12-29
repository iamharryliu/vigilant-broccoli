'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CalendarDays,
  CalendarPlus,
  Calendars,
  CloudSun,
  GraduationCap,
  Link2,
  ListTodo,
  Newspaper,
  StickyNote,
} from 'lucide-react';
import { EMBED_STORAGE, toEmbedRoute } from '@vigilant-broccoli/common-js';
import { isMobileUserAgent } from '@vigilant-broccoli/user-agent';
import {
  buildEventCalendarEmbedUrl,
  getEventCalendarColor,
  readHiddenCalendarIds,
  writeHiddenCalendarIds,
} from '@harry/personal';
import {
  BASE_CALENDAR_CONFIG,
  PERSONAL_CALENDAR_SOURCES,
} from '@harry/private';
import {
  CreateCalendarEventDialog,
  useCalendarEventBookmarklet,
  CalendarAgenda,
  CalendarEvent,
  CalendarEventDetails,
  EventCalendarLink,
  EventCalendarsList,
} from '@vigilant-broccoli/react-lib-calendar';
import {
  TabbedView,
  TabbedViewTab,
} from '@vigilant-broccoli/react-lib-higher-level';
import {
  QuickLinksPanel,
  useJournalContactLinks,
} from '@vigilant-broccoli/react-lib-quick-links';
import { CalendarVoiceInput } from './calendar-voice-input';
import { GoogleTasksView } from './google-tasks-view';
import { NotepadEditor } from './notepad-editor';
import {
  CALENDAR_TAB,
  CALENDAR_TAB_QUERY_PARAM,
  CalendarTab,
} from '../app.const';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { QUICK_LINKS } from '../constants/quick-links';
import { useBrowserTimeZone } from '../hooks/use-browser-time-zone';
import { DEMO_CALENDAR_SOURCES, IS_DEMO } from '../../../libs/demo/demo-mode';
import {
  authFetch,
  buildAuthHeaders,
  reconnectGoogle,
} from '../providers/auth-provider';

// Split into its own chunk so the weather card's code stays off the critical
// path. The tab force-mounts it, so once the chunk loads it locates and
// fetches once and switching to Weather is instant.
const WeatherView = dynamic(
  () => import('./weather-view').then(module => module.WeatherView),
  { ssr: false },
);

const NewspaperView = dynamic(
  () => import('./newspaper-view').then(module => module.NewspaperView),
  { ssr: false },
);

const LanguageLearningView = dynamic(
  () =>
    import('./language-learning-view').then(
      module => module.LanguageLearningView,
    ),
  { ssr: false },
);

const CALENDAR_TITLE = BASE_CALENDAR_CONFIG.title;

const CALENDAR_SOURCES = IS_DEMO
  ? DEMO_CALENDAR_SOURCES
  : PERSONAL_CALENDAR_SOURCES;

const BASE_CALENDAR_COLOR_BY_ID = new Map(
  CALENDAR_SOURCES.map(source => [source.id, decodeURIComponent(source.color)]),
);

const BASE_CALENDAR_NAME_BY_ID = new Map(
  CALENDAR_SOURCES.map(source => [source.id, source.label]),
);

const EVENT_CALENDARS_API = '/api/event-calendars';

const HIDDEN_CALENDARS_STORAGE_KEY = 'vb-manager-hidden-event-calendars';

const TAB_STORAGE_KEY = 'vb-manager-mobile-tab';

const TAB_ICON_SIZE = 18;

// Tab content isn't a flex child, so size the editor to the viewport minus
// the top bar and tab row.
const NOTEPAD_HEIGHT =
  'calc(100dvh - var(--topbar-h) - var(--bottombar-h) - 8rem)';
// Force-mounted panels fill without scrolling (the calendar scrolls itself),
// so panels that need the default scrolling and safe-area padding wrap in this.
const SCROLL_PANEL =
  'min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]';

// Non-force-mounted panels are block boxes, so `flex-1` children (loading
// spinners) only fill the remaining height inside this flex column.
const FILL_PANEL = 'flex h-full min-h-0 flex-col';

const canEmbed = () => true;

const fetchJournalContacts = () => authFetch(API_ENDPOINTS.JOURNAL_CONTACTS);

const CALENDAR_TABS = Object.values(CALENDAR_TAB);

const EVENTS_API = '/api/calendar/events';
const FETCH_ERROR = 'Failed to load calendar events.';

const findTab = (value: string | null | undefined) =>
  CALENDAR_TABS.find(name => name === value);

const readStoredTab = () => {
  try {
    return findTab(window.localStorage.getItem(TAB_STORAGE_KEY));
  } catch {
    return undefined;
  }
};

const writeStoredTab = (value: CalendarTab) => {
  try {
    window.localStorage.setItem(TAB_STORAGE_KEY, value);
  } catch {
    // Storage can be unavailable (private mode); the tab just isn't remembered.
  }
};

const replaceTabQueryParam = (value: CalendarTab) => {
  const params = new URLSearchParams(window.location.search);
  if (value === CALENDAR_TAB.CALENDAR) params.delete(CALENDAR_TAB_QUERY_PARAM);
  else params.set(CALENDAR_TAB_QUERY_PARAM, value);
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    query ? `?${query}` : window.location.pathname,
  );
};

const eventsApiUrl = (extraCalendarIds: string[]) => {
  const params = new URLSearchParams();
  CALENDAR_SOURCES.forEach(source => params.append('calendarId', source.id));
  extraCalendarIds.forEach(id => params.append('calendarId', id));
  return `${EVENTS_API}?${params.toString()}`;
};

const useIsMobileBrowser = () => {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  // The demo has no Google account for the desktop calendar embed, so every
  // browser gets the agenda.
  useEffect(() => {
    setIsMobile(IS_DEMO || isMobileUserAgent(navigator.userAgent));
  }, []);

  return isMobile;
};

export const HomeView = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const { prefill, clearPrefill } = useCalendarEventBookmarklet(() =>
    setCreateOpen(true),
  );
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [eventCalendars, setEventCalendars] = useState<EventCalendarLink[]>([]);
  const timeZone = useBrowserTimeZone();
  // Gates the agenda fetch below so it waits for this list once, instead of
  // firing twice — once without event calendars, once with them as soon as
  // they arrive.
  const [eventCalendarsLoaded, setEventCalendarsLoaded] = useState(false);
  const [eventCalendarsError, setEventCalendarsError] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<CalendarTab>(
    () =>
      findTab(searchParams.get(CALENDAR_TAB_QUERY_PARAM)) ??
      CALENDAR_TAB.CALENDAR,
  );
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const isMobile = useIsMobileBrowser();
  const phoneLinks = useJournalContactLinks({
    fetchContacts: fetchJournalContacts,
    enabled: tab === CALENDAR_TAB.QUICK_LINKS,
  });

  // localStorage is read after mount, not in the useState initializer, so the
  // server-rendered markup matches the first client render.
  useEffect(() => {
    if (
      findTab(
        new URLSearchParams(window.location.search).get(
          CALENDAR_TAB_QUERY_PARAM,
        ),
      )
    )
      return;
    const stored = readStoredTab();
    if (!stored || stored === CALENDAR_TAB.CALENDAR) return;
    setTab(stored);
    replaceTabQueryParam(stored);
  }, []);

  useEffect(() => {
    setHiddenIds(new Set(readHiddenCalendarIds(HIDDEN_CALENDARS_STORAGE_KEY)));
  }, []);

  const toggleHidden = (googleCalendarId: string) =>
    setHiddenIds(current => {
      const next = new Set(current);
      if (!next.delete(googleCalendarId)) next.add(googleCalendarId);
      writeHiddenCalendarIds(HIDDEN_CALENDARS_STORAGE_KEY, next);
      return next;
    });

  useEffect(() => {
    const load = async () => {
      const headers = await buildAuthHeaders();
      const res = await fetch(EVENT_CALENDARS_API, { headers });
      if (!res.ok) throw res;
      return res.json();
    };

    load()
      .then(data => setEventCalendars(data.calendars ?? []))
      .catch(() => setEventCalendarsError(true))
      .finally(() => setEventCalendarsLoaded(true));
  }, []);

  // Keyed by calendar id (not list position) so a calendar's color stays
  // the same as the list is refetched, instead of reassigning colors.
  const eventCalendarColorById = useMemo(() => {
    const colors = new Map<string, string>();
    eventCalendars.forEach((calendar, index) => {
      colors.set(calendar.googleCalendarId, getEventCalendarColor(index));
    });
    return colors;
  }, [eventCalendars]);

  const calendarSrc = useMemo(
    () =>
      buildEventCalendarEmbedUrl({
        mode: 'AGENDA',
        eventCalendars: eventCalendars.map(calendar => ({
          hiddenKey: calendar.googleCalendarId,
          googleCalendarId: calendar.googleCalendarId,
        })),
        hiddenKeys: hiddenIds,
        baseConfig: BASE_CALENDAR_CONFIG,
      }),
    [eventCalendars, hiddenIds],
  );

  const calendarColorById = useMemo(() => {
    const colors = new Map(BASE_CALENDAR_COLOR_BY_ID);
    eventCalendarColorById.forEach((color, id) =>
      colors.set(id, decodeURIComponent(color)),
    );
    return colors;
  }, [eventCalendarColorById]);

  const calendarNameById = useMemo(() => {
    const names = new Map(BASE_CALENDAR_NAME_BY_ID);
    eventCalendars.forEach(calendar =>
      names.set(calendar.googleCalendarId, calendar.name),
    );
    return names;
  }, [eventCalendars]);

  useEffect(() => {
    if (!isMobile || !eventCalendarsLoaded) return;

    let cancelled = false;
    setError(null);

    const load = async () => {
      const headers = await buildAuthHeaders();
      const res = await fetch(
        eventsApiUrl(eventCalendars.map(calendar => calendar.googleCalendarId)),
        { headers },
      );
      if (res.status === 401) {
        await reconnectGoogle();
        return null;
      }
      if (!res.ok) throw res;
      return res.json();
    };

    load()
      .then(data => {
        if (cancelled || !data) return;
        setEvents(data.events ?? []);
      })
      .catch(() => {
        if (!cancelled) setError(FETCH_ERROR);
      });

    return () => {
      cancelled = true;
    };
  }, [isMobile, refreshKey, eventCalendarsLoaded, eventCalendars]);

  const handleCreateOpenChange = (open: boolean) => {
    setCreateOpen(open);
    if (!open) {
      clearPrefill();
      setRefreshKey(key => key + 1);
    }
  };

  const handleTabChange = (next: CalendarTab) => {
    setTab(next);
    writeStoredTab(next);
    replaceTabQueryParam(next);
  };

  // Sidebar search pushes `/?tab=<tab>` while this page is already mounted.
  const tabParam = findTab(searchParams.get(CALENDAR_TAB_QUERY_PARAM));
  useEffect(() => {
    if (!tabParam) return;
    setTab(tabParam);
    writeStoredTab(tabParam);
    replaceTabQueryParam(tabParam);
  }, [tabParam]);

  const tabs: TabbedViewTab<CalendarTab>[] = [
    {
      value: CALENDAR_TAB.CALENDAR,
      label: CALENDAR_TAB.CALENDAR,
      icon: <CalendarDays size={TAB_ICON_SIZE} />,
      // Force-mounted so switching tabs doesn't reload the iframe.
      forceMount: true,
      content: (
        <>
          {isMobile === false && (
            <div className="w-full min-h-0 flex-1 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
              <iframe
                src={calendarSrc}
                className="h-full w-full dark:invert dark:hue-rotate-180"
                title={CALENDAR_TITLE}
              />
            </div>
          )}

          {isMobile === true && (
            <CalendarAgenda
              events={events}
              error={error}
              hiddenIds={hiddenIds}
              colorByCalendarId={calendarColorById}
              onEventClick={setSelectedEvent}
            />
          )}
        </>
      ),
    },
    {
      value: CALENDAR_TAB.EVENT_CALENDARS,
      label: CALENDAR_TAB.EVENT_CALENDARS,
      icon: <Calendars size={TAB_ICON_SIZE} />,
      content: (
        <EventCalendarsList
          calendars={eventCalendarsLoaded ? eventCalendars : null}
          error={eventCalendarsError}
          hiddenIds={hiddenIds}
          onToggleHidden={toggleHidden}
          timeZone={timeZone}
        />
      ),
    },
    {
      value: CALENDAR_TAB.TASKS,
      label: CALENDAR_TAB.TASKS,
      icon: <ListTodo size={TAB_ICON_SIZE} />,
      // Force-mounted so the tasks frame loads with the page.
      forceMount: true,
      content: (
        <div className={SCROLL_PANEL}>
          <GoogleTasksView storage={EMBED_STORAGE.DATABASE} storageSelect />
        </div>
      ),
    },
    {
      value: CALENDAR_TAB.NOTEPAD,
      label: CALENDAR_TAB.NOTEPAD,
      icon: <StickyNote size={TAB_ICON_SIZE} />,
      // Force-mounted so the notepad loads with the page and keeps its cursor
      // and scroll position between visits.
      forceMount: true,
      content: (
        <div className={SCROLL_PANEL}>
          <NotepadEditor style={{ height: NOTEPAD_HEIGHT }} />
        </div>
      ),
    },
    {
      value: CALENDAR_TAB.QUICK_LINKS,
      label: CALENDAR_TAB.QUICK_LINKS,
      icon: <Link2 size={TAB_ICON_SIZE} />,
      content: (
        <QuickLinksPanel
          links={[...QUICK_LINKS, ...phoneLinks]}
          enableFavorites
          canEmbed={canEmbed}
          onEmbedOpen={link => router.push(toEmbedRoute(link))}
        />
      ),
    },
    {
      value: CALENDAR_TAB.WEATHER,
      label: CALENDAR_TAB.WEATHER,
      icon: <CloudSun size={TAB_ICON_SIZE} />,
      // Force-mounted so the weather loads once on page load, not per visit.
      forceMount: true,
      content: <WeatherView />,
    },
    {
      value: CALENDAR_TAB.NEWSPAPER,
      label: CALENDAR_TAB.NEWSPAPER,
      icon: <Newspaper size={TAB_ICON_SIZE} />,
      content: (
        <div className={FILL_PANEL}>
          <NewspaperView />
        </div>
      ),
    },
    {
      value: CALENDAR_TAB.LANGUAGE_LEARNING,
      label: CALENDAR_TAB.LANGUAGE_LEARNING,
      icon: <GraduationCap size={TAB_ICON_SIZE} />,
      content: (
        <div className={FILL_PANEL}>
          <LanguageLearningView />
        </div>
      ),
    },
  ];

  return (
    <>
      <TabbedView
        tabs={tabs}
        value={tab}
        onValueChange={handleTabChange}
        actions={
          tab === CALENDAR_TAB.CALENDAR && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Create calendar event"
              title="Create calendar event"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700"
            >
              <CalendarPlus size={18} />
            </button>
          )
        }
      />

      <CalendarEventDetails
        event={selectedEvent}
        colorByCalendarId={calendarColorById}
        nameByCalendarId={calendarNameById}
        onClose={() => setSelectedEvent(null)}
      />

      <CreateCalendarEventDialog
        open={createOpen}
        onOpenChange={handleCreateOpenChange}
        initialText={prefill}
        autoParse={!!prefill}
        authFetch={authFetch}
        onUnauthorized={reconnectGoogle}
        renderVoiceAction={onTranscript => (
          <CalendarVoiceInput onTranscript={onTranscript} />
        )}
      />
    </>
  );
};
