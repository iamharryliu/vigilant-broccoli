'use client';

import { useEffect, useMemo, useState } from 'react';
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
  CalendarEvent,
  EventCalendarLink,
} from '@vigilant-broccoli/react-lib-calendar';
import { DEMO_CALENDAR_SOURCES, IS_DEMO } from '../../../libs/demo/demo-mode';
import { buildAuthHeaders, reconnectGoogle } from '../providers/auth-provider';

export const CALENDAR_TITLE = BASE_CALENDAR_CONFIG.title;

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

const EVENTS_API = '/api/calendar/events';
const FETCH_ERROR = 'Failed to load calendar events.';

const eventsApiUrl = (extraCalendarIds: string[]) => {
  const params = new URLSearchParams();
  CALENDAR_SOURCES.forEach(source => params.append('calendarId', source.id));
  extraCalendarIds.forEach(id => params.append('calendarId', id));
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  params.set('timeMin', startOfToday.toISOString());
  return `${EVENTS_API}?${params.toString()}`;
};

// Shared by the home page and /test so the agenda and the Google embed read
// the same calendars, hidden ids and colors.
export const useHomeCalendar = ({ fetchEvents }: { fetchEvents: boolean }) => {
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [eventCalendars, setEventCalendars] = useState<EventCalendarLink[]>([]);
  // Gates the agenda fetch below so it waits for this list once, instead of
  // firing twice — once without event calendars, once with them as soon as
  // they arrive.
  const [eventCalendarsLoaded, setEventCalendarsLoaded] = useState(false);
  const [eventCalendarsError, setEventCalendarsError] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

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
    if (!fetchEvents || !eventCalendarsLoaded) return;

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
  }, [fetchEvents, refreshKey, eventCalendarsLoaded, eventCalendars]);

  return {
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
    refresh: () => setRefreshKey(key => key + 1),
  };
};
