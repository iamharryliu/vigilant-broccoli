'use client';

import { useEffect, useState } from 'react';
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
  CreateCalendarEventDialog,
  useCalendarEventBookmarklet,
  CalendarAgenda,
  CalendarEvent,
  CalendarEventDetails,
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
import { CALENDAR_TITLE, useHomeCalendar } from '../hooks/use-home-calendar';
import { IS_DEMO } from '../../../libs/demo/demo-mode';
import { authFetch, reconnectGoogle } from '../providers/auth-provider';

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
// The borderless tasks frame spans the page gutter (-mx-4 undoes the page's
// px-4) because its own p-4 already insets the list to the other tabs' edge,
// and rows' hover bands bleed into that padding; inside the gutter they were
// clipped at the frame's edge.
const FULL_BLEED_PANEL = `${SCROLL_PANEL} -mx-4`;

// Non-force-mounted panels are block boxes, so `flex-1` children (loading
// spinners) only fill the remaining height inside this flex column.
const FILL_PANEL = 'flex h-full min-h-0 flex-col';

const canEmbed = () => true;

const fetchJournalContacts = () => authFetch(API_ENDPOINTS.JOURNAL_CONTACTS);

const CALENDAR_TABS = Object.values(CALENDAR_TAB);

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
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null,
  );
  const timeZone = useBrowserTimeZone();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<CalendarTab>(
    () =>
      findTab(searchParams.get(CALENDAR_TAB_QUERY_PARAM)) ??
      CALENDAR_TAB.CALENDAR,
  );
  const isMobile = useIsMobileBrowser();
  const {
    events,
    error,
    eventCalendars,
    eventCalendarsLoaded,
    eventCalendarsError,
    hiddenIds,
    toggleHidden,
    calendarSrc,
    calendarColorById,
    calendarNameById,
    refresh,
  } = useHomeCalendar({ fetchEvents: isMobile === true });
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

  const handleCreateOpenChange = (open: boolean) => {
    setCreateOpen(open);
    if (!open) {
      clearPrefill();
      refresh();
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
        <div className={FULL_BLEED_PANEL}>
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
