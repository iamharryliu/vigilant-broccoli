import {
  DEFAULT_TIME_ZONE,
  GOOGLE_CALENDAR_EMBED_URL,
  TIME_ZONE_PARAM,
} from './calendars.consts';
import { CalendarViewMode } from './calendars.types';

export const buildGoogleCalendarUrl = (googleCalendarId: string) =>
  `${GOOGLE_CALENDAR_EMBED_URL}?src=${encodeURIComponent(googleCalendarId)}`;

export const withViewMode = (url: string, mode: CalendarViewMode) =>
  `${url}&mode=${mode}`;

export const getBrowserTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIME_ZONE;

// Without a time zone the embed renders in the calendar's own zone.
export const withTimeZone = (url: string, timeZone: string) => {
  const zonedUrl = new URL(url);
  zonedUrl.searchParams.set(TIME_ZONE_PARAM, timeZone);
  return zonedUrl.toString();
};

// The public endpoint builds `?src=<plain id>` links (see buildGoogleCalendarUrl
// in VB Express), so the Google calendar id is recoverable from the URL.
export const getGoogleCalendarId = (url: string) =>
  new URL(url).searchParams.get('src');
