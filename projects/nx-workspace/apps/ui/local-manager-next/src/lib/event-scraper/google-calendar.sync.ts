import { calendar_v3 } from 'googleapis';
import { ScrapedEvent } from './scraped-event.types';
import { CALENDAR_TIME_ZONE, DEFAULT_EVENT_DURATION_HOURS } from './event-time';

const FACEBOOK_EVENT_ID_PREFIX = 'fbevent';
// Google event ids allow only a-v and 0-9 (base32hex), so a prefix cannot
// contain w-z: "ext" is rejected with "Invalid resource id value".
const EXTERNAL_EVENT_ID_PREFIX = 'ical';
const EVENT_ID_PREFIXES = [FACEBOOK_EVENT_ID_PREFIX, EXTERNAL_EVENT_ID_PREFIX];
const HTTP_CONFLICT = 409;
const EVENTS_LIST_MAX_RESULTS = 2500;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// Facebook renders a narrow no-break space (U+202F), not a regular space,
// between a time and its AM/PM marker — \s matches both, a literal ' ' matches
// only the latter and silently fails to match every real event.
// Numbered rather than named capture groups: tsconfig.base.json targets es2015,
// which predates named groups.
// The weekday and year are optional (Facebook drops them for the current year,
// e.g. "Oct 17 at 10:00 PM – Oct 18 at 11:45 PM CEST"), and the range end is
// either a bare time or a full date and time when the event crosses midnight.
const DATE_TIME_RANGE_PATTERN =
  /^(?:\w+,\s)?(\w+)\s(\d{1,2})(?:,\s(\d{4}))?\sat\s(\d{1,2}):(\d{2})\s(AM|PM)\s*[–-]\s*(?:(?:\w+,\s)?(\w+)\s(\d{1,2})(?:,\s(\d{4}))?\sat\s)?(\d{1,2}):(\d{2})\s(AM|PM)/;
const DATE_TIME_SINGLE_PATTERN =
  /^(?:\w+,\s)?(\w+)\s(\d{1,2})(?:,\s(\d{4}))?\sat\s(\d{1,2}):(\d{2})\s(AM|PM)/;
// Multi-day events shown with no time and no year, e.g. "Fri, Sep 25 - Sep 26".
const DATE_ONLY_RANGE_PATTERN =
  /^\w+,\s(\w+)\s(\d{1,2})\s*-\s*(?:(\w+)\s)?(\d{1,2})/;

interface EventDateRange {
  start: string;
  end: string;
  allDay?: boolean;
}

const pad = (value: string | number) => String(value).padStart(2, '0');
const to24Hour = (hour: string, period: string) => {
  const hour12 = Number(hour) % 12;
  return period.toUpperCase() === 'PM' ? hour12 + 12 : hour12;
};
const findMonthNumber = (monthText: string) =>
  MONTH_NAMES.findIndex(name => name.startsWith(monthText)) + 1;
const buildLocalDateTime = (
  year: string | number,
  month: number,
  day: string | number,
  hour: number,
  minute: string | number,
) => `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00`;
const buildDateOnly = (year: number, month: number, day: string | number) =>
  `${year}-${pad(month)}-${pad(day)}`;

const inferYearForMonthDay = (monthNumber: number, day: number) => {
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
  );
  const candidate = new Date(Date.UTC(now.getFullYear(), monthNumber - 1, day));
  return candidate < today ? now.getFullYear() + 1 : now.getFullYear();
};

// Facebook omits the year for the current one, so pick the year that puts the
// date nearest today; unlike inferYearForMonthDay this keeps just-past events
// in the past instead of pushing them a year ahead.
const inferNearestYear = (monthNumber: number, day: number) => {
  const now = Date.now();
  const currentYear = new Date().getFullYear();
  return [currentYear - 1, currentYear, currentYear + 1].reduce((best, year) =>
    Math.abs(Date.UTC(year, monthNumber - 1, day) - now) <
    Math.abs(Date.UTC(best, monthNumber - 1, day) - now)
      ? year
      : best,
  );
};

interface RangeGroups {
  month: string;
  day: string;
  year?: string;
  startHour: string;
  startMinute: string;
  startPeriod: string;
  endMonth?: string;
  endDay?: string;
  endYear?: string;
  endHour: string;
  endMinute: string;
  endPeriod: string;
}

interface SingleGroups {
  month: string;
  day: string;
  year?: string;
  startHour: string;
  startMinute: string;
  startPeriod: string;
}

interface DateOnlyGroups {
  startMonth: string;
  startDay: string;
  endMonth?: string;
  endDay: string;
}

const buildRangeFromMatch = (groups: RangeGroups): EventDateRange | null => {
  const monthNumber = findMonthNumber(groups.month);
  const endMonthNumber = groups.endMonth
    ? findMonthNumber(groups.endMonth)
    : monthNumber;
  if (!monthNumber || !endMonthNumber) return null;

  const startHour24 = to24Hour(groups.startHour, groups.startPeriod);
  const endHour24 = to24Hour(groups.endHour, groups.endPeriod);
  const startYear = groups.year
    ? Number(groups.year)
    : inferNearestYear(monthNumber, Number(groups.day));

  const endYear = groups.endYear
    ? Number(groups.endYear)
    : endMonthNumber < monthNumber
      ? startYear + 1
      : startYear;
  const end = new Date(
    Date.UTC(
      endYear,
      endMonthNumber - 1,
      Number(groups.endDay ?? groups.day),
      endHour24,
      Number(groups.endMinute),
    ),
  );
  // A bare end time at or before the start (9 PM - 1 AM) ends the next day.
  if (
    !groups.endDay &&
    endHour24 * 60 + Number(groups.endMinute) <=
      startHour24 * 60 + Number(groups.startMinute)
  ) {
    end.setUTCDate(end.getUTCDate() + 1);
  }

  return {
    start: buildLocalDateTime(
      startYear,
      monthNumber,
      groups.day,
      startHour24,
      groups.startMinute,
    ),
    end: buildLocalDateTime(
      end.getUTCFullYear(),
      end.getUTCMonth() + 1,
      end.getUTCDate(),
      end.getUTCHours(),
      end.getUTCMinutes(),
    ),
  };
};

const buildDefaultDurationRange = (
  groups: SingleGroups,
): EventDateRange | null => {
  const monthNumber = findMonthNumber(groups.month);
  if (!monthNumber) return null;

  const startHour24 = to24Hour(groups.startHour, groups.startPeriod);
  const startYear = groups.year
    ? Number(groups.year)
    : inferNearestYear(monthNumber, Number(groups.day));
  const endDate = new Date(
    Date.UTC(
      startYear,
      monthNumber - 1,
      Number(groups.day),
      startHour24 + DEFAULT_EVENT_DURATION_HOURS,
      Number(groups.startMinute),
    ),
  );

  return {
    start: buildLocalDateTime(
      startYear,
      monthNumber,
      groups.day,
      startHour24,
      groups.startMinute,
    ),
    end: buildLocalDateTime(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth() + 1,
      endDate.getUTCDate(),
      endDate.getUTCHours(),
      endDate.getUTCMinutes(),
    ),
  };
};

const buildDateOnlyRange = (groups: DateOnlyGroups): EventDateRange | null => {
  const startMonthNumber = findMonthNumber(groups.startMonth);
  const endMonthNumber = findMonthNumber(groups.endMonth ?? groups.startMonth);
  if (!startMonthNumber || !endMonthNumber) return null;

  const startYear = inferYearForMonthDay(
    startMonthNumber,
    Number(groups.startDay),
  );
  const endYear = endMonthNumber < startMonthNumber ? startYear + 1 : startYear;

  // Calendar's all-day end.date is exclusive — the day after the last day.
  const endExclusive = new Date(
    Date.UTC(endYear, endMonthNumber - 1, Number(groups.endDay) + 1),
  );

  return {
    allDay: true,
    start: buildDateOnly(startYear, startMonthNumber, groups.startDay),
    end: buildDateOnly(
      endExclusive.getUTCFullYear(),
      endExclusive.getUTCMonth() + 1,
      endExclusive.getUTCDate(),
    ),
  };
};

export const parseEventDateTimeRange = (
  dateTimeText: string,
): EventDateRange | null => {
  const rangeMatch = dateTimeText.match(DATE_TIME_RANGE_PATTERN);
  if (rangeMatch) {
    const [
      ,
      month,
      day,
      year,
      startHour,
      startMinute,
      startPeriod,
      endMonth,
      endDay,
      endYear,
      endHour,
      endMinute,
      endPeriod,
    ] = rangeMatch;
    return buildRangeFromMatch({
      month,
      day,
      year,
      startHour,
      startMinute,
      startPeriod,
      endMonth,
      endDay,
      endYear,
      endHour,
      endMinute,
      endPeriod,
    });
  }

  const singleMatch = dateTimeText.match(DATE_TIME_SINGLE_PATTERN);
  if (singleMatch) {
    const [, month, day, year, startHour, startMinute, startPeriod] =
      singleMatch;
    return buildDefaultDurationRange({
      month,
      day,
      year,
      startHour,
      startMinute,
      startPeriod,
    });
  }

  const dateOnlyMatch = dateTimeText.match(DATE_ONLY_RANGE_PATTERN);
  if (dateOnlyMatch) {
    const [, startMonth, startDay, endMonth, endDay] = dateOnlyMatch;
    return buildDateOnlyRange({ startMonth, startDay, endMonth, endDay });
  }

  return null;
};

const buildCalendarEventId = (event: ScrapedEvent) =>
  `${event.external ? EXTERNAL_EVENT_ID_PREFIX : FACEBOOK_EVENT_ID_PREFIX}${event.id}`;

const buildEventRequestBody = (
  event: ScrapedEvent,
  range: EventDateRange,
): calendar_v3.Schema$Event => ({
  id: buildCalendarEventId(event),
  summary: event.title,
  description: [event.description, event.url].filter(Boolean).join('\n\n'),
  location: event.location,
  start: range.allDay
    ? { date: range.start }
    : { dateTime: range.start, timeZone: event.timeZone ?? CALENDAR_TIME_ZONE },
  end: range.allDay
    ? { date: range.end }
    : { dateTime: range.end, timeZone: event.timeZone ?? CALENDAR_TIME_ZONE },
  recurrence: event.recurrence,
});

const upsertEvent = async (
  calendar: calendar_v3.Calendar,
  calendarId: string,
  event: ScrapedEvent,
  range: EventDateRange,
) => {
  const requestBody = buildEventRequestBody(event, range);
  try {
    await calendar.events.insert({ calendarId, requestBody });
  } catch (error) {
    if ((error as { code?: number }).code !== HTTP_CONFLICT) throw error;
    await calendar.events.update({
      calendarId,
      eventId: requestBody.id as string,
      requestBody,
    });
  }
};

const deleteStaleEvents = async (
  calendar: calendar_v3.Calendar,
  calendarId: string,
  currentEventIds: Set<string>,
) => {
  // Sources drop past events from the scrape, so only events that have not
  // ended yet can be judged stale; past ones stay on the calendar.
  const { data } = await calendar.events.list({
    calendarId,
    timeMin: new Date().toISOString(),
    showDeleted: false,
    maxResults: EVENTS_LIST_MAX_RESULTS,
  });

  const existingEvents = (data.items || []).filter(item =>
    EVENT_ID_PREFIXES.some(prefix => item.id?.startsWith(prefix)),
  );
  const staleEvents = existingEvents.filter(
    item => !currentEventIds.has(item.id as string),
  );

  // A partial or empty scrape (expired login, layout change) would otherwise
  // wipe the calendar.
  if (staleEvents.length && currentEventIds.size * 2 < existingEvents.length) {
    return {
      removed: 0,
      staleDeletionSkipped: `scrape returned ${currentEventIds.size} of ${existingEvents.length} synced events`,
    };
  }

  for (const staleEvent of staleEvents) {
    await calendar.events.delete({
      calendarId,
      eventId: staleEvent.id as string,
    });
  }
  return { removed: staleEvents.length };
};

const getEventRange = (event: ScrapedEvent): EventDateRange | null => {
  if (event.start && event.end) {
    return { start: event.start, end: event.end, allDay: event.allDay };
  }
  return event.dateTime ? parseEventDateTimeRange(event.dateTime) : null;
};

export const syncEventsToCalendar = async (
  calendar: calendar_v3.Calendar,
  calendarId: string,
  events: ScrapedEvent[],
) => {
  const syncedEventIds = new Set<string>();
  let skipped = 0;

  for (const event of events) {
    const range = getEventRange(event);
    if (!range) {
      skipped++;
      continue;
    }
    await upsertEvent(calendar, calendarId, event, range);
    syncedEventIds.add(buildCalendarEventId(event));
  }

  const { removed, staleDeletionSkipped } = await deleteStaleEvents(
    calendar,
    calendarId,
    syncedEventIds,
  );

  return {
    synced: syncedEventIds.size,
    skipped,
    removed,
    staleDeletionSkipped,
  };
};
