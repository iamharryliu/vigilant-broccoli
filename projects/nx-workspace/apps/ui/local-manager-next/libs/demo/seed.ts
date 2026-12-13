import {
  WEATHER_CONDITION,
  WEATHER_PROVIDER,
  type WeatherSnapshot,
} from '@vigilant-broccoli/common-js';
import {
  SECTION,
  SUBSCRIPTION_ID,
  type NewspaperResponse,
} from '@vigilant-broccoli/newspaper';
import type { TodoRow } from '../../src/app/api/todo/_lib/todo-markdown.utils';
import type { JournalContact } from '../../src/lib/journal-contacts';
import {
  BackgroundTask,
  TASK_KIND,
  TASK_STATUS,
} from '../../src/app/constants/background-tasks';
import {
  EVENT_SOURCE_TYPE,
  EventCalendar,
} from '../../src/app/constants/event-calendars';
import { DEMO_USER } from './demo-mode';
import { createMockStore } from './task-store';

// Every record below is fictional; nothing here may come from real accounts.

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

// Seed dates are relative to server start so the demo never looks stale.
const hoursFromNow = (hours: number) =>
  new Date(Date.now() + hours * MS_PER_HOUR).toISOString();
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * MS_PER_DAY).toISOString();

const SEED_TASK_LISTS = [
  {
    title: 'Personal',
    tasks: [
      { title: 'Book dentist appointment', due: daysFromNow(2) },
      { title: 'Renew library card' },
      { title: 'Plan weekend hike', notes: 'Check the trail map first' },
    ],
  },
  {
    title: 'Work',
    tasks: [
      { title: 'Review onboarding checklist', due: daysFromNow(1) },
      { title: 'Draft Q3 roadmap notes' },
      { title: 'Reply to design feedback' },
    ],
  },
  {
    title: 'Groceries',
    tasks: [{ title: 'Oat milk' }, { title: 'Basil' }, { title: 'Lemons' }],
  },
];

export const createSeededTaskStore = () => {
  const store = createMockStore();
  SEED_TASK_LISTS.forEach(({ title, tasks }) => {
    const list = store.createTaskList(title);
    tasks.forEach(task =>
      store.createTask(list.id, task.title, task.notes, task.due),
    );
  });
  return store;
};

export const NOTEPAD_CONTENT = `# Scratchpad

- Call the bike shop about the brake pads
- Ideas for the team offsite: board games, picnic, museum
- Wi-Fi name for guests: "Rivera-Guest"
`;

export const createEventCalendars = (): EventCalendar[] => [
  {
    id: 'demo-calendar-1',
    name: 'City Jazz Nights',
    googleCalendarId: 'demo-jazz@group.calendar.example.com',
    isPublic: true,
    language: 'English',
    sources: [
      {
        url: 'https://events.example.com/jazz',
        sourceType: EVENT_SOURCE_TYPE.WEB_PAGE,
      },
    ],
    createdAt: daysFromNow(-30),
    updatedAt: daysFromNow(-1),
    lastSyncedAt: hoursFromNow(-6),
    lastSyncMessage: 'Synced 12 events',
  },
  {
    id: 'demo-calendar-2',
    name: 'Riverside Climbing Gym',
    googleCalendarId: 'demo-climbing@group.calendar.example.com',
    isPublic: false,
    language: 'English',
    sources: [
      {
        url: 'https://climbing.example.com/events',
        sourceType: EVENT_SOURCE_TYPE.WEB_PAGE,
      },
    ],
    createdAt: daysFromNow(-14),
    updatedAt: daysFromNow(-2),
    lastSyncedAt: hoursFromNow(-30),
    lastSyncMessage: 'Synced 4 events',
  },
];

const calendarEvent = (
  summary: string,
  startHours: number,
  durationHours: number,
  location?: string,
) => ({
  summary,
  location,
  start: { dateTime: hoursFromNow(startHours) },
  end: { dateTime: hoursFromNow(startHours + durationHours) },
});

export const createCalendarEvents = () => ({
  success: true,
  todayEvents: [
    calendarEvent('Team stand-up', 1, 0.5, 'Video call'),
    calendarEvent('Lunch with Sam', 3, 1, 'Harbour Café'),
  ],
  upcomingEvents: [
    calendarEvent('Climbing session', 26, 2, 'Riverside Climbing Gym'),
    calendarEvent('Jazz night', 50, 3, 'Blue Note Hall'),
    calendarEvent('Quarterly planning', 74, 2, 'Room 4B'),
  ],
});

export const createBackgroundTasks = (): BackgroundTask[] => [
  {
    id: 'demo-sync-2',
    kind: TASK_KIND.CALENDAR_SYNC,
    title: 'Sync 2 event calendars',
    status: TASK_STATUS.SUCCEEDED,
    startedAt: hoursFromNow(-6),
    finishedAt: hoursFromNow(-5.9),
    output:
      'City Jazz Nights: Synced 12 events\nRiverside Climbing Gym: Synced 4 events',
  },
  {
    id: 'demo-sync-1',
    kind: TASK_KIND.CALENDAR_SYNC,
    title: 'Sync 2 event calendars',
    status: TASK_STATUS.PARTIAL,
    startedAt: hoursFromNow(-30),
    finishedAt: hoursFromNow(-29.9),
    output:
      'City Jazz Nights: Synced 11 events\nRiverside Climbing Gym: Source timed out',
  },
];

// One item per column: the first is subscribed ("Our stack"), the second falls
// to "everything else".
// Stands in for the phone numbers read from the owner's journal; the demo never reads one.
export const DEMO_JOURNAL_CONTACTS: JournalContact[] = [
  { provider: 'Home mobile', number: '+1 (555) 010-0142' },
  { provider: 'Travel SIM', number: '+46 70 000 00 00' },
];

export const createNewspaper = (): NewspaperResponse => ({
  items: [
    {
      title: 'Example Router OS 4.2 fixes remote code execution flaw',
      source: 'Example Security Advisories',
      section: SECTION.SECURITY,
      reason: 'remote code execution',
      link: 'https://security.example.com/advisories/router-os-4-2',
      published: Date.now() - 4 * MS_PER_HOUR,
      stackMatch: 'Example Router OS',
      subscriptions: [SUBSCRIPTION_ID.OUR_STACK],
    },
    {
      title: 'Sample Browser 120 patches an actively exploited bug',
      source: 'Example Vendor Blog',
      section: SECTION.SECURITY,
      reason: 'actively exploited',
      link: 'https://blog.example.com/sample-browser-120',
      published: Date.now() - 28 * MS_PER_HOUR,
      subscriptions: [],
    },
  ],
  failedSources: [],
  checkedSources: 2,
  fetchedAt: Date.now(),
});

const todoRow = (
  id: string,
  type: string,
  priority: string,
  brief: string,
  description: string,
): TodoRow => ({
  id,
  type,
  priority,
  agent: 'Claude',
  effort: 'Low',
  model: 'Sonnet',
  brief,
  description,
  recommendedFix: 'See description.',
});

export const TODO_ROWS: TodoRow[] = [
  todoRow(
    'a1b2c3',
    'Feature Enhancements',
    'Medium',
    'Add dark mode to the reading list',
    'The reading list page ignores the theme preference.',
  ),
  todoRow(
    'd4e5f6',
    'Maintenance',
    'Low',
    'Bump the chart library',
    'A minor release fixes tooltip flicker.',
  ),
  todoRow(
    'a7b8c9',
    'Security',
    'High',
    'Rotate the sample webhook secret',
    'The example webhook secret is older than 90 days.',
  ),
];

export const API_KEYS = [
  {
    id: 'demo-key-1',
    name: 'Home automation',
    email: DEMO_USER.EMAIL,
    services: ['weather'],
    start: 'vb_demo1',
    enabled: true,
    createdAt: daysFromNow(-60),
    lastRequest: hoursFromNow(-2),
  },
  {
    id: 'demo-key-2',
    name: 'Old laptop',
    email: DEMO_USER.EMAIL,
    services: ['email'],
    start: 'vb_demo2',
    enabled: false,
    createdAt: daysFromNow(-200),
    lastRequest: null,
  },
];

export type DemoFile = { path: string; content: string };

export const CMS_FILES: DemoFile[] = [
  {
    path: 'blog/hello-world.md',
    content: '# Hello world\n\nA sample blog post stored in the demo bucket.',
  },
  {
    path: 'blog/drafts/garden-notes.md',
    content: '# Garden notes\n\nTomatoes need staking by June.',
  },
  { path: 'readme.txt', content: 'Sample files for the CMS demo.' },
];

export const KNOWLEDGE_BASE_FILES: DemoFile[] = [
  {
    path: 'recipes/pancakes.md',
    content: '# Pancakes\n\n2 eggs, 250 ml milk, 120 g flour, pinch of salt.',
  },
  {
    path: 'travel/packing-list.md',
    content: '# Packing list\n\n- Passport\n- Charger\n- Rain jacket',
  },
];

export const createWeather = (): WeatherSnapshot => ({
  provider: WEATHER_PROVIDER.OPEN_METEO,
  location: { latitude: 55.6, longitude: 13 },
  timezoneOffsetSeconds: 3600,
  current: {
    temperatureC: 14,
    feelsLikeC: 12,
    humidityPercent: 70,
    windSpeedKph: 18,
    windGustKph: 30,
    precipitationMm: 0,
    snowfallCm: 0,
    condition: WEATHER_CONDITION.PARTLY_CLOUDY,
    isDay: true,
  },
  hourly: [],
  daily: [],
});

export const CHAT_REPLY = `This is a canned reply from the Local Manager demo, so no AI model was called.

In the full app the chatbot answers with OpenAI, can draft calendar events and tasks, and can cite your knowledge base files.`;
