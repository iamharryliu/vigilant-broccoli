import type { JournalContact } from '@vigilant-broccoli/common-js';
import {
  SECTION,
  SUBSCRIPTION_ID,
  type NewspaperItem,
} from '@vigilant-broccoli/newspaper';
import {
  LANGUAGE,
  WORD_TYPE,
  type Language,
  type SentenceResult,
  type WordEntry,
  type WordType,
} from '@vigilant-broccoli/react-lib-language-learning';
import { DEMO_CALENDAR_ID } from './demo-mode';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const daysFromNow = (offset: number) => new Date(Date.now() + offset * DAY_MS);
const dateKey = (offset: number) =>
  daysFromNow(offset).toISOString().slice(0, 10);
const atHour = (offset: number, hour: number) => {
  const date = daysFromNow(offset);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
};

// Stands in for the phone numbers read from the owner's journal; the demo never reads one.
export const DEMO_JOURNAL_CONTACTS: JournalContact[] = [
  { provider: 'Home mobile', number: '+1 (555) 010-0142' },
  { provider: 'Travel SIM', number: '+46 70 000 00 00' },
];

export type DemoCalendarEvent = {
  id: string;
  calendarId: string;
  summary: string;
  start: string;
  end: string;
  allDay: boolean;
  location?: string;
  description?: string;
};

export type DemoEventCalendar = {
  id: string;
  name: string;
  googleCalendarId: string;
};

export type DemoTask = {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  updated: string;
  completed?: string;
  status: 'needsAction' | 'completed';
};

export type DemoTaskList = { id: string; title: string; tasks: DemoTask[] };

export const DEMO_EVENT_CALENDARS: DemoEventCalendar[] = [
  {
    id: 'demo-event-calendar-1',
    name: 'Riverside Running Club',
    googleCalendarId: 'running-club@mobile-manager.demo',
  },
  {
    id: 'demo-event-calendar-2',
    name: 'Maple Street Library',
    googleCalendarId: 'library@mobile-manager.demo',
  },
];

const timed = (
  id: string,
  calendarId: string,
  summary: string,
  offset: number,
  hour: number,
  hours: number,
  location?: string,
): DemoCalendarEvent => ({
  id,
  calendarId,
  summary,
  start: atHour(offset, hour),
  end: atHour(offset, hour + hours),
  allDay: false,
  location,
});

const allDay = (
  id: string,
  calendarId: string,
  summary: string,
  offset: number,
): DemoCalendarEvent => ({
  id,
  calendarId,
  summary,
  start: dateKey(offset),
  end: dateKey(offset + 1),
  allDay: true,
});

export const seedCalendarEvents = (): DemoCalendarEvent[] => [
  timed(
    'demo-event-1',
    DEMO_CALENDAR_ID.PERSONAL,
    'Dentist check-up',
    0,
    15,
    1,
    '12 Harbor Lane',
  ),
  timed(
    'demo-event-2',
    DEMO_CALENDAR_ID.FAMILY,
    'Dinner with Sam and Priya',
    0,
    23,
    2,
  ),
  timed('demo-event-3', DEMO_CALENDAR_ID.PERSONAL, 'Swedish lesson', 1, 17, 1),
  timed(
    'demo-event-4',
    DEMO_EVENT_CALENDARS[0].googleCalendarId,
    '5K group run',
    2,
    14,
    1,
    'Riverside Park gate',
  ),
  allDay('demo-event-5', DEMO_CALENDAR_ID.FAMILY, 'Grandma visits', 3),
  timed(
    'demo-event-6',
    DEMO_EVENT_CALENDARS[1].googleCalendarId,
    'Author talk: Northern Lights',
    4,
    18,
    2,
    'Maple Street Library',
  ),
  timed('demo-event-7', DEMO_CALENDAR_ID.PERSONAL, 'Car service', 6, 13, 2),
  allDay('demo-event-8', DEMO_CALENDAR_ID.HOLIDAYS, 'Community holiday', 9),
  timed('demo-event-9', DEMO_CALENDAR_ID.FAMILY, 'Book club', 12, 19, 2),
];

const task = (
  id: string,
  title: string,
  extra: Partial<DemoTask> = {},
): DemoTask => ({
  id,
  title,
  status: 'needsAction',
  updated: daysFromNow(-1).toISOString(),
  ...extra,
});

const done = (id: string, title: string, completedOffset: number) =>
  task(id, title, {
    status: 'completed',
    completed: daysFromNow(completedOffset).toISOString(),
  });

export const seedTaskLists = (): DemoTaskList[] => [
  {
    id: 'demo-list-errands',
    title: 'Errands',
    tasks: [
      task('demo-task-1', 'Buy oat milk and bread'),
      task('demo-task-2', 'Return library books', {
        due: `${dateKey(2)}T00:00:00.000Z`,
      }),
      task('demo-task-3', 'Pick up dry cleaning'),
      done('demo-task-4', 'Renew bike insurance', -2),
    ],
  },
  {
    id: 'demo-list-home',
    title: 'Home',
    tasks: [
      task('demo-task-5', 'Water the balcony plants', {
        notes: 'Basil needs extra',
      }),
      task('demo-task-6', 'Fix the squeaky hallway door'),
      done('demo-task-7', 'Book window cleaning', -5),
    ],
  },
];

export const DEMO_NOTEPAD_CONTENT = `# Weekend plan

- Saturday: group run, then farmers market
- Sunday: call Grandma, meal prep

## Ideas
- Try the new ramen place on Elm Street
- Look up beginner pottery classes
`;

const NEWS_SOURCE = 'Demo Security Wire';

// The Newspaper tab shows only subscribed items, so each one carries the
// "Our stack" subscription.
export const seedNewspaper = (): NewspaperItem[] =>
  [
    {
      title: 'Popular photo app patches token leak in share links',
      reason: 'critical advisory',
      stackMatch: 'photo-app',
      hoursAgo: 3,
    },
    {
      title: 'Browser update fixes actively exploited rendering bug',
      reason: 'actively exploited',
      stackMatch: 'Browser',
      hoursAgo: 9,
    },
    {
      title: 'Router vendor issues firmware fix for remote admin flaw',
      reason: 'remote code execution',
      stackMatch: 'Router',
      hoursAgo: 26,
    },
  ].map(({ title, reason, stackMatch, hoursAgo }, index) => ({
    title,
    reason,
    stackMatch,
    source: NEWS_SOURCE,
    section: SECTION.SECURITY,
    subscriptions: [SUBSCRIPTION_ID.OUR_STACK],
    // The list keys rows by link.
    link: `https://example.com/newspaper/${index + 1}`,
    published: Date.now() - hoursAgo * HOUR_MS,
  }));

const translation = (word: string, synonyms: string[], pinyin = '') => ({
  word,
  synonyms,
  pinyin,
});

export type DemoWord = {
  type: WordType;
  antonym: string;
  entry: WordEntry;
  sentences: Record<Language, SentenceResult>;
};

const sentence = (text: string, english: string, pinyin = '') => ({
  sentence: text,
  translation: english,
  pinyin,
});

export const DEMO_WORDS: DemoWord[] = [
  {
    type: WORD_TYPE.NOUN,
    antonym: '',
    entry: {
      [LANGUAGE.ENGLISH]: translation('water', ['drink', 'liquid']),
      [LANGUAGE.SWEDISH]: translation('vatten', ['dricka']),
      [LANGUAGE.FRENCH]: translation('eau', ['boisson']),
      [LANGUAGE.SPANISH]: translation('agua', ['bebida']),
      [LANGUAGE.CHINESE]: translation('水', ['饮料'], 'shuǐ'),
    },
    sentences: {
      [LANGUAGE.ENGLISH]: sentence(
        'Can I have a glass of water?',
        'Can I have a glass of water?',
      ),
      [LANGUAGE.SWEDISH]: sentence(
        'Kan jag få ett glas vatten?',
        'Can I have a glass of water?',
      ),
      [LANGUAGE.FRENCH]: sentence(
        "Je peux avoir un verre d'eau ?",
        'Can I have a glass of water?',
      ),
      [LANGUAGE.SPANISH]: sentence(
        '¿Me da un vaso de agua?',
        'Can I have a glass of water?',
      ),
      [LANGUAGE.CHINESE]: sentence(
        '我可以要一杯水吗？',
        'Can I have a glass of water?',
        'Wǒ kěyǐ yào yì bēi shuǐ ma?',
      ),
    },
  },
  {
    type: WORD_TYPE.ADJECTIVE,
    antonym: 'cold',
    entry: {
      [LANGUAGE.ENGLISH]: translation('warm', ['mild', 'cozy']),
      [LANGUAGE.SWEDISH]: translation('varm', ['ljum', 'mysig']),
      [LANGUAGE.FRENCH]: translation('chaud', ['doux']),
      [LANGUAGE.SPANISH]: translation('cálido', ['templado']),
      [LANGUAGE.CHINESE]: translation('温暖', ['暖和'], 'wēnnuǎn'),
    },
    sentences: {
      [LANGUAGE.ENGLISH]: sentence(
        'It is warm outside today.',
        'It is warm outside today.',
      ),
      [LANGUAGE.SWEDISH]: sentence(
        'Det är varmt ute idag.',
        'It is warm outside today.',
      ),
      [LANGUAGE.FRENCH]: sentence(
        "Il fait chaud dehors aujourd'hui.",
        'It is warm outside today.',
      ),
      [LANGUAGE.SPANISH]: sentence(
        'Hoy hace un día cálido.',
        'It is a warm day today.',
      ),
      [LANGUAGE.CHINESE]: sentence(
        '今天外面很温暖。',
        'It is warm outside today.',
        'Jīntiān wàimiàn hěn wēnnuǎn.',
      ),
    },
  },
  {
    type: WORD_TYPE.VERB,
    antonym: 'write',
    entry: {
      [LANGUAGE.ENGLISH]: translation('read', ['study', 'browse']),
      [LANGUAGE.SWEDISH]: translation('läsa', ['studera']),
      [LANGUAGE.FRENCH]: translation('lire', ['étudier']),
      [LANGUAGE.SPANISH]: translation('leer', ['estudiar']),
      [LANGUAGE.CHINESE]: translation('读', ['阅读', '看'], 'dú'),
    },
    sentences: {
      [LANGUAGE.ENGLISH]: sentence(
        'I read a book every evening.',
        'I read a book every evening.',
      ),
      [LANGUAGE.SWEDISH]: sentence(
        'Jag läser en bok varje kväll.',
        'I read a book every evening.',
      ),
      [LANGUAGE.FRENCH]: sentence(
        'Je lis un livre chaque soir.',
        'I read a book every evening.',
      ),
      [LANGUAGE.SPANISH]: sentence(
        'Leo un libro cada noche.',
        'I read a book every night.',
      ),
      [LANGUAGE.CHINESE]: sentence(
        '我每天晚上读一本书。',
        'I read a book every evening.',
        'Wǒ měitiān wǎnshang dú yì běn shū.',
      ),
    },
  },
  {
    type: WORD_TYPE.PHRASE,
    antonym: '',
    entry: {
      [LANGUAGE.ENGLISH]: translation('thank you', ['thanks', 'cheers']),
      [LANGUAGE.SWEDISH]: translation('tack', ['tack så mycket']),
      [LANGUAGE.FRENCH]: translation('merci', ['merci beaucoup']),
      [LANGUAGE.SPANISH]: translation('gracias', ['muchas gracias']),
      [LANGUAGE.CHINESE]: translation('谢谢', ['多谢'], 'xièxie'),
    },
    sentences: {
      [LANGUAGE.ENGLISH]: sentence(
        'Thank you for the coffee!',
        'Thank you for the coffee!',
      ),
      [LANGUAGE.SWEDISH]: sentence(
        'Tack för kaffet!',
        'Thank you for the coffee!',
      ),
      [LANGUAGE.FRENCH]: sentence(
        'Merci pour le café !',
        'Thank you for the coffee!',
      ),
      [LANGUAGE.SPANISH]: sentence(
        '¡Gracias por el café!',
        'Thank you for the coffee!',
      ),
      [LANGUAGE.CHINESE]: sentence(
        '谢谢你的咖啡！',
        'Thank you for the coffee!',
        'Xièxie nǐ de kāfēi!',
      ),
    },
  },
];

export const DEMO_TRANSCRIPT = 'Buy birthday card and book a table for Friday';

export const DEMO_PARSED_TASKS = [
  'Buy birthday card',
  'Book a table for Friday',
];
