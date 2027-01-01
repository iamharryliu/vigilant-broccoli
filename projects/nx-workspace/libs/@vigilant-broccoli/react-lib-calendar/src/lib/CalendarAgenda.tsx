'use client';

import {
  type Ref,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ColorDot } from '@vigilant-broccoli/react-lib';
import { parseEventDate } from './date.utils';

export interface CalendarEventPerson {
  displayName?: string;
  email?: string;
}

export interface CalendarEventAttendee extends CalendarEventPerson {
  responseStatus?: string;
  self?: boolean;
  organizer?: boolean;
}

// Mirrors GoogleCalendarEvent from google-workspace, a Node lib this browser
// lib must not depend on.
export interface CalendarEvent {
  id: string;
  calendarId: string;
  summary: string;
  start: string;
  end: string;
  allDay: boolean;
  htmlLink?: string;
  location?: string;
  description?: string;
  hangoutLink?: string;
  attendees?: CalendarEventAttendee[];
  organizer?: CalendarEventPerson;
  recurringEventId?: string;
}

// A per-day row; source is the event it was split from, which clicks report.
interface AgendaEntry extends CalendarEvent {
  source: CalendarEvent;
  // Set on the last day of a timed multi-day event, which shows its end time.
  until?: string;
  // Set on the first day of a timed multi-day event, which shows only its
  // start because the end falls on a later day.
  continues?: boolean;
}

interface EventDayGroup {
  key: string;
  date: Date;
  events: AgendaEntry[];
}

const EMPTY_MESSAGE = 'No upcoming events.';
const ALL_DAY_LABEL = 'All day';
const UNTIL_LABEL = 'Until';
const TODAY_LABEL = 'Today';
export const CALENDAR_EVENT_FALLBACK_COLOR = '#9ca3af';
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const NOW_REFRESH_MS = 60 * 1000;
// Leaves some earlier events in view above the "now" line.
const NOW_LINE_VIEWPORT_FRACTION = 0.18;

// The agenda owns its scrolling so the page stays fixed to the viewport. The
// scrollbar is hidden because Chromium paints sticky headings over a nested
// scroller's overlay scrollbar, leaving a gap in its thumb at each heading.
const AGENDA_SCROLLER_CLASS =
  'min-h-0 w-full flex-1 overflow-y-auto overscroll-contain rounded-lg border border-gray-200 dark:border-gray-700 pb-[env(safe-area-inset-bottom)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

const dateOnly = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const isSameDay = (a: Date, b: Date) =>
  dateOnly(a).getTime() === dateOnly(b).getTime();

// All-day ends are exclusive dates; timed ends are instants, so one ending
// exactly at midnight does not reach into the next day.
const daySpan = (event: CalendarEvent) => {
  const startDay = dateOnly(parseEventDate(event.start));
  const end = parseEventDate(event.end);
  if (event.allDay) {
    return Math.round((end.getTime() - startDay.getTime()) / MS_PER_DAY);
  }
  const endDay = dateOnly(new Date(end.getTime() - 1));
  return Math.round((endDay.getTime() - startDay.getTime()) / MS_PER_DAY) + 1;
};

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

const formatTimeRange = (start: string, end: string) =>
  `${formatTime(start)} – ${formatTime(end)}`;

// Timed events keep their start time on the first day and end time on the
// last, as Google's agenda does; only the days between read as all day.
const expandMultiDayEvent = (event: CalendarEvent): AgendaEntry[] => {
  const span = daySpan(event);
  if (span <= 1) return [{ ...event, source: event }];

  const startDay = dateOnly(parseEventDate(event.start));
  return Array.from({ length: span }, (_, index) => {
    const occurrenceDate = new Date(startDay);
    occurrenceDate.setDate(occurrenceDate.getDate() + index);
    const isFirst = index === 0;
    const isLast = index === span - 1;
    const entry: AgendaEntry = {
      ...event,
      id: `${event.id}-day${index + 1}`,
      summary: `${event.summary} (Day ${index + 1}/${span})`,
      start: occurrenceDate.toISOString(),
      allDay: true,
      source: event,
    };
    if (event.allDay) return entry;
    if (isFirst) {
      return { ...entry, start: event.start, allDay: false, continues: true };
    }
    if (isLast) return { ...entry, allDay: false, until: event.end };
    return entry;
  });
};

// Within a day: events carried over from yesterday ("Until …"), then all-day
// events, then timed events by start.
const entryRank = (entry: AgendaEntry) => {
  if (entry.until) return 0;
  if (entry.allDay) return 1;
  return 2;
};

// Starts mix bare dates, offset timestamps and UTC ISO strings, so compare
// instants rather than strings.
const compareEntries = (a: AgendaEntry, b: AgendaEntry) => {
  const aStart = parseEventDate(a.start);
  const bStart = parseEventDate(b.start);
  return (
    dateOnly(aStart).getTime() - dateOnly(bStart).getTime() ||
    entryRank(a) - entryRank(b) ||
    aStart.getTime() - bStart.getTime()
  );
};

const formatEventTime = (event: AgendaEntry) => {
  if (event.allDay) return ALL_DAY_LABEL;
  if (event.until) return `${UNTIL_LABEL} ${formatTime(event.until)}`;
  if (event.continues) return formatTime(event.start);
  return formatTimeRange(event.start, event.end);
};

const formatDateHeading = (date: Date) => {
  if (isSameDay(date, new Date())) return TODAY_LABEL;
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
};

const groupEventsByDay = (events: AgendaEntry[]): EventDayGroup[] => {
  const groups = new Map<string, AgendaEntry[]>();
  events.forEach(event => {
    const key = dateOnly(parseEventDate(event.start)).toISOString();
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  });
  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, dayEvents]) => ({
      key,
      date: new Date(key),
      events: dayEvents,
    }));
};

const useNow = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), NOW_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return now;
};

// Index to insert the "now" line at: before the first timed event that has not
// started, but never above an all-day event.
const findNowLineIndex = (events: CalendarEvent[], now: Date) => {
  const nowMs = now.getTime();
  const upcomingIndex = events.findIndex(
    event => !event.allDay && new Date(event.start).getTime() > nowMs,
  );
  const lastAllDayIndex = events.reduce(
    (last, event, index) => (event.allDay ? index : last),
    -1,
  );
  return Math.max(
    upcomingIndex === -1 ? events.length : upcomingIndex,
    lastAllDayIndex + 1,
  );
};

const AGENDA_ROW_CLASS =
  'flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800';

const AgendaRowContent = ({
  event,
  colorByCalendarId,
}: {
  event: AgendaEntry;
  colorByCalendarId: Map<string, string>;
}) => (
  <>
    <ColorDot
      color={
        colorByCalendarId.get(event.calendarId) ?? CALENDAR_EVENT_FALLBACK_COLOR
      }
    />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
        {event.summary}
      </span>
      <span className="text-xs text-gray-500 dark:text-gray-400">
        {formatEventTime(event)}
      </span>
    </span>
  </>
);

const NowLine = ({ ref }: { ref: Ref<HTMLLIElement> }) => (
  <li ref={ref} aria-label="Now" className="flex items-center py-0 pl-3 pr-4">
    <ColorDot color="red" size="sm" />
    <span className="h-px flex-1 bg-red-500" />
  </li>
);

// Sets scrollTop directly: scrollIntoView can also scroll the outer page on
// mobile Safari. The visible area starts below the today heading, which sticks
// to the top of the container.
const scrollNowLineIntoView = (
  container: HTMLElement,
  nowLine: HTMLElement,
  todayHeading: HTMLElement,
) => {
  const obscuredHeight = todayHeading.offsetHeight;
  const visibleHeight = container.clientHeight - obscuredHeight;
  const containerTop =
    container.getBoundingClientRect().top + container.clientTop;
  const lineOffset = nowLine.getBoundingClientRect().top - containerTop;
  const target =
    container.scrollTop +
    lineOffset -
    obscuredHeight -
    visibleHeight * NOW_LINE_VIEWPORT_FRACTION;
  const maxScrollTop = container.scrollHeight - container.clientHeight;
  container.scrollTop = Math.min(Math.max(target, 0), maxScrollTop);
};

interface CalendarAgendaProps {
  // null while loading.
  events: CalendarEvent[] | null;
  error?: string | null;
  hiddenIds: Set<string>;
  colorByCalendarId: Map<string, string>;
  // When set, rows are buttons reporting the original (unsplit) event instead
  // of links to Google Calendar.
  onEventClick?: (event: CalendarEvent) => void;
}

export const CalendarAgenda = ({
  events,
  error,
  hiddenIds,
  colorByCalendarId,
  onEventClick,
}: CalendarAgendaProps) => {
  const now = useNow();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const nowLineRef = useRef<HTMLLIElement>(null);
  const todayHeadingRef = useRef<HTMLParagraphElement>(null);
  const hasAutoScrolledRef = useRef(false);

  // Changes once a day, so the minute tick doesn't regroup the list.
  const todayMs = dateOnly(now).getTime();

  // Events that began on an earlier day still overlap today; like Google's
  // agenda, start at today and drop their rows for past days.
  const agendaGroups = useMemo(
    () =>
      events &&
      groupEventsByDay(
        events
          .filter(event => !hiddenIds.has(event.calendarId))
          .flatMap(expandMultiDayEvent)
          .filter(
            entry => dateOnly(parseEventDate(entry.start)).getTime() >= todayMs,
          )
          .sort(compareEntries),
      ),
    [events, hiddenIds, todayMs],
  );

  // Scrolls once, when events first render with layout. Later renders (the
  // minute tick, refetches, visibility toggles) must not move the list under
  // the user. When the force-mounted Calendar tab is hidden (a restored
  // non-Calendar tab) there is no layout yet, so wait until it is shown.
  useLayoutEffect(() => {
    if (hasAutoScrolledRef.current || agendaGroups === null) return;
    const scroller = scrollerRef.current;
    const nowLine = nowLineRef.current;
    const todayHeading = todayHeadingRef.current;
    if (!scroller || !nowLine || !todayHeading) {
      hasAutoScrolledRef.current = true;
      return;
    }

    const scrollIfLaidOut = () => {
      if (nowLine.getClientRects().length === 0) return false;
      hasAutoScrolledRef.current = true;
      scrollNowLineIntoView(scroller, nowLine, todayHeading);
      return true;
    };

    if (scrollIfLaidOut()) return;
    const observer = new ResizeObserver(() => {
      if (scrollIfLaidOut()) observer.disconnect();
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [agendaGroups]);

  return (
    <div ref={scrollerRef} className={AGENDA_SCROLLER_CLASS}>
      {error && (
        <p className="p-4 text-sm text-red-600 dark:text-red-300">{error}</p>
      )}
      {!error && agendaGroups !== null && agendaGroups.length === 0 && (
        <p className="p-4 text-sm text-gray-500 dark:text-gray-400">
          {EMPTY_MESSAGE}
        </p>
      )}
      {!error &&
        agendaGroups !== null &&
        agendaGroups.map(group => (
          <div key={group.key}>
            <p
              ref={isSameDay(group.date, now) ? todayHeadingRef : undefined}
              className="sticky top-0 z-10 bg-gray-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-950 dark:text-gray-400"
            >
              {formatDateHeading(group.date)}
            </p>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {group.events.flatMap((event, index) => [
                isSameDay(group.date, now) &&
                  index === findNowLineIndex(group.events, now) && (
                    <NowLine key="now-line" ref={nowLineRef} />
                  ),
                <li key={`${event.calendarId}-${event.id}`}>
                  {onEventClick ? (
                    <button
                      type="button"
                      onClick={() => onEventClick(event.source)}
                      className={AGENDA_ROW_CLASS}
                    >
                      <AgendaRowContent
                        event={event}
                        colorByCalendarId={colorByCalendarId}
                      />
                    </button>
                  ) : (
                    <a
                      href={event.htmlLink ?? '#'}
                      target="_blank"
                      rel="noreferrer"
                      className={AGENDA_ROW_CLASS}
                    >
                      <AgendaRowContent
                        event={event}
                        colorByCalendarId={colorByCalendarId}
                      />
                    </a>
                  )}
                </li>,
              ])}
              {isSameDay(group.date, now) &&
                findNowLineIndex(group.events, now) === group.events.length && (
                  <NowLine ref={nowLineRef} />
                )}
            </ul>
          </div>
        ))}
    </div>
  );
};
