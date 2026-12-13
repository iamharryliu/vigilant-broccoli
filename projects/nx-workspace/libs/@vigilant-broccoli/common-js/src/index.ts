export * from './lib/node-environment/node-environment.consts';
export * from './lib/http/http.consts';
export * from './lib/honeypot/honeypot.consts';
export * from './lib/honeypot/honeypot.utils';
export * from './lib/location/location.model';
export * from './lib/services/services.consts';
export * from './lib/socket/socket.consts';
export * from './lib/job-application-bookmarklet/job-application-bookmarklet.consts';
export * from './lib/calendar-event-bookmarklet/calendar-event-bookmarklet.consts';
export * from './lib/device/mobile-user-agent';
export * from './lib/google-calendar/google-calendar.const';
export * from './lib/google-calendar/google-calendar.models';
export * from './lib/google-calendar/google-calendar.utils';
export * from './lib/locale/locale.utils';
export * from './lib/journal/journal-contacts.models';

export const FORM_TYPE = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
} as const;

export type FormType = (typeof FORM_TYPE)[keyof typeof FORM_TYPE];

export const OPEN_TYPE = {
  BROWSER: 'browser',
  MAC_APPLICATION: 'mac_application',
  FILE_SYSTEM: 'file_system',
  VSCODE: 'vscode',
  INTERNAL: 'internal',
  // Clicking copies the link's `target` (such as a phone number) instead of opening it.
  COPY: 'copy',
} as const;

export type OpenType = (typeof OPEN_TYPE)[keyof typeof OPEN_TYPE];

export type QuickLink = {
  label: string;
  target: string;
  type: OpenType;
  subgroup?: string;
  args?: string;
  embed?: boolean;
};

export * from './lib/embed/embed.utils';
export * from './lib/embed/embed-session.consts';
export * from './lib/embed/embed-storage.consts';

export * from './lib/llm/llm.consts';
export * from './lib/llm/llm.types';

export * from './lib/jsonplaceholder/jsonplaceholder.services';
export * from './lib/jsonplaceholder/jsonplaceholder.types';

export * from './lib/utils/env.utils';
export * from './lib/utils/string.utils';
export * from './lib/utils/date.utils';
export * from './lib/utils/solar.utils';
export * from './lib/utils/lunar.utils';

export * from './lib/weather/weather.model';
export * from './lib/weather/local-weather';
export * from './lib/weather/open-meteo.provider';

export const DATE_CONST = {
  DAY: [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
};
export * from './lib/file-explorer/file-explorer.types';
export * from './lib/weather/preparation';
export * from './lib/weather/weather-embed.consts';
