import {
  GOOGLE_CALENDAR,
  OPEN_TYPE,
  type QuickLink,
} from '@vigilant-broccoli/common-js';
import type { PersonalCalendarSource } from '@harry/personal';

// Read as a literal so Next inlines it into both the server and browser bundles.
export const IS_DEMO = process.env.NEXT_PUBLIC_MOBILE_MANAGER_DEMO === 'true';

export const DEMO_DISABLED_MESSAGE =
  'Not available in the Mobile Manager demo.';

export const DEMO_ACCESS_TOKEN = 'mobile-manager-demo-token';

export const DEMO_USER = {
  id: '00000000-0000-4000-8000-000000000101',
  email: 'alex@mobile-manager.demo',
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: { provider: 'google' },
  user_metadata: { full_name: 'Alex Rivera' },
  created_at: '2026-01-01T00:00:00.000Z',
};

export const DEMO_CALENDAR_ID = {
  PERSONAL: 'personal@mobile-manager.demo',
  FAMILY: 'family@mobile-manager.demo',
  HOLIDAYS: 'holidays@mobile-manager.demo',
} as const;

// Stand-ins for the owner's calendars, so the demo agenda never names them.
export const DEMO_CALENDAR_SOURCES: readonly PersonalCalendarSource[] = [
  {
    id: DEMO_CALENDAR_ID.PERSONAL,
    color: GOOGLE_CALENDAR.CALENDAR_COLOR.GREEN,
    label: 'Personal',
    kind: 'owner',
  },
  {
    id: DEMO_CALENDAR_ID.FAMILY,
    color: GOOGLE_CALENDAR.CALENDAR_COLOR.BLUE,
    label: 'Family',
    kind: 'shared',
  },
  {
    id: DEMO_CALENDAR_ID.HOLIDAYS,
    color: GOOGLE_CALENDAR.CALENDAR_COLOR.RED,
    label: 'Holidays',
    kind: 'shared',
  },
];

export const DEMO_QUICK_LINKS: QuickLink[] = [
  {
    label: 'Wikipedia',
    target: 'https://en.wikipedia.org',
    type: OPEN_TYPE.BROWSER,
    subgroup: 'Reference',
  },
  {
    label: 'MDN Web Docs',
    target: 'https://developer.mozilla.org',
    type: OPEN_TYPE.BROWSER,
    subgroup: 'Reference',
  },
  {
    label: 'OpenStreetMap',
    target: 'https://www.openstreetmap.org',
    type: OPEN_TYPE.BROWSER,
    subgroup: 'Maps',
  },
];
