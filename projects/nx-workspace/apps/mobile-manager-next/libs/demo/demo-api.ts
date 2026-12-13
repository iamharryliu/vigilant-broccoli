import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
  HTTP_METHOD,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import {
  LANGUAGE,
  LANGUAGE_ORDER,
  WORD_TYPE_ORDER,
  type Language,
  type WordType,
} from '@vigilant-broccoli/react-lib-language-learning';
import { DEMO_ACCESS_TOKEN, DEMO_DISABLED_MESSAGE } from './demo-mode';
import {
  DEMO_EVENT_CALENDARS,
  DEMO_JOURNAL_CONTACTS,
  DEMO_NOTEPAD_CONTENT,
  DEMO_PARSED_TASKS,
  DEMO_TRANSCRIPT,
  DEMO_WORDS,
  type DemoCalendarEvent,
  type DemoTask,
  type DemoTaskList,
  seedCalendarEvents,
  seedNewspaper,
  seedTaskLists,
} from './seed';

type Handler = (
  request: Request,
  store: DemoStore,
) => Promise<Response> | Response;

type NotepadDocument = {
  content: string;
  yjsState: string | null;
  updatedAt: string | null;
};

type DemoStore = {
  events: DemoCalendarEvent[];
  taskLists: DemoTaskList[];
  notepad: NotepadDocument;
  nextId: number;
};

const DEFAULT_TASK_LIST_ID = '@default';
const DEFAULT_CALENDAR_ID = 'primary';
const GOOGLE_CALENDAR_EMBED_URL = 'https://calendar.google.com/calendar/embed';
const DEMO_EVENT_HOUR = 10;
const SILENT_AUDIO_SECONDS = 0.3;
const SAMPLE_RATE = 8000;

const STORE_KEY = Symbol.for('mobile-manager-demo-store');

// Lives on globalThis so dev-server module reloads keep the session's edits;
// it resets when the server restarts.
const getStore = (): DemoStore => {
  const holder = globalThis as { [STORE_KEY]?: DemoStore };
  holder[STORE_KEY] ??= {
    events: seedCalendarEvents(),
    taskLists: seedTaskLists(),
    notepad: {
      content: DEMO_NOTEPAD_CONTENT,
      yjsState: null,
      updatedAt: new Date().toISOString(),
    },
    nextId: 1,
  };
  return holder[STORE_KEY];
};

const json = (body: unknown, status: number = HTTP_STATUS_CODES.OK) =>
  Response.json(body, { status });

const error = (message: string, status: number) =>
  json({ error: message }, status);

const searchParam = (request: Request, name: string) =>
  new URL(request.url).searchParams.get(name);

const newId = (store: DemoStore, prefix: string) =>
  `demo-${prefix}-${Date.now()}-${store.nextId++}`;

const pickRandom = <T>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)];

const findTaskList = (
  store: DemoStore,
  taskListId: string | null | undefined,
) =>
  !taskListId || taskListId === DEFAULT_TASK_LIST_ID
    ? store.taskLists[0]
    : store.taskLists.find(list => list.id === taskListId);

const withTaskList =
  (
    resolveId: (request: Request) => Promise<string | null | undefined>,
    handle: (
      list: DemoTaskList,
      request: Request,
      store: DemoStore,
    ) => Promise<Response> | Response,
  ): Handler =>
  async (request, store) => {
    const list = findTaskList(store, await resolveId(request.clone()));
    return list
      ? handle(list, request, store)
      : error('Task list not found', HTTP_STATUS_CODES.INVALID_PATH);
  };

const listIdFromQuery = async (request: Request) =>
  searchParam(request, 'taskListId');
const listIdFromBody = async (request: Request) =>
  ((await request.json()) as { taskListId?: string }).taskListId;

const listTasks: Handler = withTaskList(listIdFromQuery, (list, request) => {
  const status = searchParam(request, 'status');
  const tasks = list.tasks.filter(task =>
    status === 'active'
      ? task.status === 'needsAction'
      : status === 'completed'
        ? task.status === 'completed'
        : true,
  );
  return json({ tasks });
});

const createTask: Handler = async (request, store) => {
  const body = (await request.json()) as Partial<DemoTask> & {
    taskListId?: string;
  };
  const list = findTaskList(store, body.taskListId);
  if (!list)
    return error('Task list not found', HTTP_STATUS_CODES.INVALID_PATH);
  const task: DemoTask = {
    id: newId(store, 'task'),
    title: body.title ?? '',
    notes: body.notes,
    due: body.due,
    status: body.status ?? 'needsAction',
    updated: new Date().toISOString(),
  };
  list.tasks.unshift(task);
  return json({ task });
};

const updateTask: Handler = async (request, store) => {
  const { taskListId, taskId, ...changes } =
    (await request.json()) as Partial<DemoTask> & {
      taskListId?: string;
      taskId?: string;
    };
  const task = findTaskList(store, taskListId)?.tasks.find(
    t => t.id === taskId,
  );
  if (!task) return error('Task not found', HTTP_STATUS_CODES.INVALID_PATH);
  const now = new Date().toISOString();
  Object.assign(
    task,
    Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    ),
    { updated: now },
  );
  if (changes.status === 'completed') task.completed ??= now;
  if (changes.status === 'needsAction') delete task.completed;
  return json({ task });
};

const deleteTask: Handler = withTaskList(listIdFromQuery, (list, request) => {
  const taskId = searchParam(request, 'taskId');
  list.tasks = list.tasks.filter(task => task.id !== taskId);
  return json({ success: true });
});

const listTaskLists: Handler = (request, store) => {
  const taskLists = store.taskLists.map(({ id, title }) => ({ id, title }));
  if (searchParam(request, 'includeActiveCounts') !== 'true')
    return json({ taskLists });
  const activeTaskCounts = Object.fromEntries(
    store.taskLists.map(list => [
      list.id,
      list.tasks.filter(task => task.status === 'needsAction').length,
    ]),
  );
  return json({ taskLists, activeTaskCounts });
};

const createTaskList: Handler = async (request, store) => {
  const { title } = (await request.json()) as { title: string };
  const taskList = { id: newId(store, 'list'), title, tasks: [] };
  store.taskLists.push(taskList);
  return json({ taskList: { id: taskList.id, title } });
};

const renameTaskList: Handler = withTaskList(
  listIdFromQuery,
  async (list, request) => {
    list.title = ((await request.json()) as { title: string }).title;
    return json({ taskList: { id: list.id, title: list.title } });
  },
);

const deleteTaskList: Handler = (request, store) => {
  const taskListId = searchParam(request, 'taskListId');
  store.taskLists = store.taskLists.filter(list => list.id !== taskListId);
  return json({ success: true });
};

const createTasks: Handler = withTaskList(
  listIdFromBody,
  async (list, request, store) => {
    const { items } = (await request.json()) as { items: string[] };
    const results = items.map(title => {
      const task: DemoTask = {
        id: newId(store, 'task'),
        title,
        status: 'needsAction',
        updated: new Date().toISOString(),
      };
      list.tasks.unshift(task);
      return { title, success: true, taskId: task.id };
    });
    return json({ results });
  },
);

const moveTask: Handler = withTaskList(
  listIdFromBody,
  async (list, request) => {
    const { taskId, previous } = (await request.json()) as {
      taskId: string;
      previous?: string | null;
    };
    const task = list.tasks.find(t => t.id === taskId);
    if (!task) return error('Task not found', HTTP_STATUS_CODES.INVALID_PATH);
    const rest = list.tasks.filter(t => t.id !== taskId);
    const index = previous ? rest.findIndex(t => t.id === previous) + 1 : 0;
    rest.splice(index, 0, task);
    list.tasks = rest;
    return json({ task });
  },
);

const listEvents: Handler = (request, store) => {
  const calendarIds = new Set(
    new URL(request.url).searchParams.getAll('calendarId'),
  );
  return json({
    events: store.events
      .filter(event => calendarIds.has(event.calendarId))
      .sort((a, b) => a.start.localeCompare(b.start)),
  });
};

const createEvent: Handler = async (request, store) => {
  const body = (await request.json()) as Partial<DemoCalendarEvent> & {
    calendarId?: string;
  };
  const event: DemoCalendarEvent = {
    id: newId(store, 'event'),
    calendarId: body.calendarId || DEFAULT_CALENDAR_ID,
    summary: body.summary ?? '',
    start: body.start ?? new Date().toISOString(),
    end: body.end || body.start || new Date().toISOString(),
    allDay: !!body.allDay,
    location: body.location,
    description: body.description,
  };
  store.events.push(event);
  return json({ success: true, event });
};

// Stands in for the LLM: the text becomes tomorrow's one-hour event.
const parseEvent: Handler = async request => {
  const { text, timeZone } = (await request.json()) as {
    text?: string;
    timeZone?: string;
  };
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  start.setHours(DEMO_EVENT_HOUR, 0, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return json({
    events: [
      {
        summary: text?.trim() || 'Coffee with Jamie',
        description: '',
        location: '',
        start: start.toISOString(),
        end: end.toISOString(),
        timeZone: timeZone ?? 'UTC',
        allDay: false,
        recurrence: [],
      },
    ],
  });
};

const listEventCalendars: Handler = () =>
  json({
    calendars: DEMO_EVENT_CALENDARS.map(calendar => ({
      ...calendar,
      url: `${GOOGLE_CALENDAR_EMBED_URL}?src=${encodeURIComponent(calendar.googleCalendarId)}`,
    })),
  });

const getNotepad: Handler = (_request, store) => json(store.notepad);

// Mirrors notepad-store.server's optimistic concurrency: a save must be based
// on the current version, and only such a save may empty the notepad.
const saveNotepad: Handler = async (request, store) => {
  const { content, yjsState, baseUpdatedAt, allowEmpty } =
    (await request.json()) as {
      content?: string;
      yjsState?: string | null;
      baseUpdatedAt?: string | null;
      allowEmpty?: boolean;
    };
  const current = store.notepad;
  const emptiesNotepad =
    !content && !(allowEmpty && baseUpdatedAt) && current.content;
  if (!baseUpdatedAt || baseUpdatedAt !== current.updatedAt || emptiesNotepad) {
    return json(current, HTTP_STATUS_CODES.CONFLICT);
  }
  store.notepad = {
    content: content ?? '',
    yjsState: yjsState ?? null,
    updatedAt: new Date().toISOString(),
  };
  return json(store.notepad);
};

const findWord = (word: string) => {
  const needle = word.toLowerCase();
  return DEMO_WORDS.find(candidate =>
    LANGUAGE_ORDER.some(language => {
      const { word: translated, synonyms } = candidate.entry[language];
      return [translated, ...synonyms].some(
        text => text.toLowerCase() === needle,
      );
    }),
  );
};

const pickWord = (type: WordType | undefined, exclude: string[]) => {
  const seen = new Set(exclude.map(word => word.toLowerCase()));
  const ofType = DEMO_WORDS.filter(word => !type || word.type === type);
  const unseen = ofType.filter(
    word => !seen.has(word.entry[LANGUAGE.ENGLISH].word.toLowerCase()),
  );
  return pickRandom(unseen.length > 0 ? unseen : ofType);
};

const getWord: Handler = async request => {
  const {
    type,
    exclude = [],
    word,
  } = (await request.json()) as {
    type?: WordType;
    exclude?: string[];
    word?: string;
  };
  const validType = type && WORD_TYPE_ORDER.includes(type) ? type : undefined;
  const picked = (word && findWord(word)) || pickWord(validType, exclude);
  return json({
    entry: picked.entry,
    type: picked.type,
    antonym: picked.antonym,
  });
};

const getSentence: Handler = async request => {
  const { language, word } = (await request.json()) as {
    language?: Language;
    word?: string;
  };
  if (!language || !word || !LANGUAGE_ORDER.includes(language)) {
    return error('Invalid request', HTTP_STATUS_CODES.BAD_REQUEST);
  }
  return json((findWord(word) ?? DEMO_WORDS[0]).sentences[language]);
};

// A short silent WAV, so playback and autoplay sequencing run without a TTS vendor.
const silentWav = () => {
  const samples = Math.round(SAMPLE_RATE * SILENT_AUDIO_SECONDS);
  const buffer = new ArrayBuffer(44 + samples);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) =>
    [...text].forEach((char, i) =>
      view.setUint8(offset + i, char.charCodeAt(0)),
    );
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeText(36, 'data');
  view.setUint32(40, samples, true);
  new Uint8Array(buffer, 44).fill(128);
  return buffer;
};

const textToSpeech: Handler = () =>
  new Response(silentWav(), {
    headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' },
  });

const ROUTES: Record<string, Partial<Record<string, Handler>>> = {
  '/api/auth/google-token': {
    [HTTP_METHOD.POST]: () => json({ success: true }),
  },
  '/api/calendar/events': {
    [HTTP_METHOD.GET]: listEvents,
    [HTTP_METHOD.POST]: createEvent,
  },
  '/api/calendar/parse': { [HTTP_METHOD.POST]: parseEvent },
  '/api/event-calendars': { [HTTP_METHOD.GET]: listEventCalendars },
  '/api/journal-contacts': {
    [HTTP_METHOD.GET]: () => json({ contacts: DEMO_JOURNAL_CONTACTS }),
  },
  '/api/language-learning/sentence': { [HTTP_METHOD.POST]: getSentence },
  '/api/language-learning/word': { [HTTP_METHOD.POST]: getWord },
  '/api/notepad': {
    [HTTP_METHOD.GET]: getNotepad,
    [HTTP_METHOD.POST]: saveNotepad,
  },
  '/api/newspaper': {
    [HTTP_METHOD.GET]: () => {
      const items = seedNewspaper();
      return json({
        items,
        failedSources: [],
        checkedSources: 1,
        fetchedAt: Date.now(),
      });
    },
  },
  '/api/speech-to-text': {
    [HTTP_METHOD.POST]: () => json({ transcript: DEMO_TRANSCRIPT }),
  },
  '/api/tasks': {
    [HTTP_METHOD.GET]: listTasks,
    [HTTP_METHOD.POST]: createTask,
    [HTTP_METHOD.PATCH]: updateTask,
    [HTTP_METHOD.DELETE]: deleteTask,
  },
  '/api/tasks/create': { [HTTP_METHOD.POST]: createTasks },
  '/api/tasks/lists': {
    [HTTP_METHOD.GET]: listTaskLists,
    [HTTP_METHOD.POST]: createTaskList,
    [HTTP_METHOD.PATCH]: renameTaskList,
    [HTTP_METHOD.DELETE]: deleteTaskList,
  },
  '/api/tasks/move': { [HTTP_METHOD.POST]: moveTask },
  '/api/tasks/parse-image': {
    [HTTP_METHOD.POST]: () => json({ items: DEMO_PARSED_TASKS }),
  },
  '/api/tasks/parse-text': {
    [HTTP_METHOD.POST]: () => json({ items: DEMO_PARSED_TASKS }),
  },
  '/api/text-to-speech': { [HTTP_METHOD.POST]: textToSpeech },
  '/api/transcribe': {
    [HTTP_METHOD.POST]: () => json({ text: DEMO_TRANSCRIPT }),
  },
};

// Answers every /api route from the in-memory store and canned results, so the
// demo never reaches Supabase, Google, VB Express or a speech vendor.
// `pathname` is the original /api/... path: the demo route receives requests
// rewritten to /api/demo/..., so request.url does not carry it.
export const handleDemoApiRequest = (
  request: Request,
  pathname: string,
): Promise<Response> | Response => {
  const authHeader = request.headers.get(AUTHORIZATION_HEADER);
  if (authHeader !== `${BEARER_PREFIX}${DEMO_ACCESS_TOKEN}`) {
    return error('Invalid session', HTTP_STATUS_CODES.UNAUTHORIZED);
  }
  const handler = ROUTES[pathname]?.[request.method];
  return handler
    ? handler(request, getStore())
    : error(DEMO_DISABLED_MESSAGE, HTTP_STATUS_CODES.INVALID_PATH);
};
