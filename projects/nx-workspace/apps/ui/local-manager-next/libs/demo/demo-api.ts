import {
  CONTENT_TYPE_HEADER,
  FILE_ENTRY_KIND,
  FileEntry,
  HTTP_METHOD,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import type { KanbanState } from '@vigilant-broccoli/react-lib-tasks';
import { API_ENDPOINTS } from '../../src/app/constants/api-endpoints';
import { DEMO_DISABLED_MESSAGE, DEMO_KANBAN_BOARD_URL } from './demo-mode';
import {
  API_KEYS,
  CHAT_REPLY,
  CMS_FILES,
  DEMO_JOURNAL_CONTACTS,
  DemoFile,
  KNOWLEDGE_BASE_FILES,
  NOTEPAD_CONTENT,
  TODO_ROWS,
  createBackgroundTasks,
  createCalendarEvents,
  createEventCalendars,
  createNewspaper,
  createSeededTaskStore,
  createWeather,
} from './seed';
import { MockTask } from './task-store';

const DEFAULT_TASK_LIST_ID = '@default';
const COMPLETED_STATUS = 'completed';
const TEXT_CONTENT_TYPE = 'text/plain; charset=utf-8';

type Handler = (request: Request, url: URL) => Response | Promise<Response>;

const createState = () => ({
  tasks: createSeededTaskStore(),
  notepad: { content: NOTEPAD_CONTENT, updatedAt: new Date().toISOString() },
  kanban: null as KanbanState | null,
});

// One store per server process: survives dev-server module reloads, resets on
// restart, and is shared by every visitor.
const globalStore = globalThis as typeof globalThis & {
  localManagerDemoState?: ReturnType<typeof createState>;
};
const state = () => (globalStore.localManagerDemoState ??= createState());

const disabled = () =>
  Response.json(
    { error: DEMO_DISABLED_MESSAGE },
    { status: HTTP_STATUS_CODES.FORBIDDEN },
  );

const readJson = async (request: Request) =>
  request.json().catch(() => ({}) as Record<string, unknown>);

// Google Tasks' `@default` is the first list.
const resolveListId = (taskListId: string | null | undefined) => {
  const lists = state().tasks.getTaskLists();
  return !taskListId || taskListId === DEFAULT_TASK_LIST_ID
    ? (lists[0]?.id ?? DEFAULT_TASK_LIST_ID)
    : taskListId;
};

const definedFields = (fields: Partial<MockTask>) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined),
  ) as Partial<MockTask>;

const tasksRoute: Partial<Record<string, Handler>> = {
  [HTTP_METHOD.GET]: (_, url) => {
    // The store drops completed tasks, so a completed-only query is empty.
    if (url.searchParams.get('status') === COMPLETED_STATUS)
      return Response.json({ tasks: [] });
    const taskListId = resolveListId(url.searchParams.get('taskListId'));
    return Response.json({ tasks: state().tasks.getTasks(taskListId) });
  },
  [HTTP_METHOD.POST]: async request => {
    const body = await readJson(request);
    const task = state().tasks.createTask(
      resolveListId(body.taskListId),
      body.title,
      body.notes,
      body.due,
    );
    return Response.json({ task });
  },
  [HTTP_METHOD.PATCH]: async request => {
    const body = await readJson(request);
    const task = state().tasks.updateTask(
      resolveListId(body.taskListId),
      body.taskId,
      definedFields({
        title: body.title,
        notes: body.notes,
        due: body.due,
        status: body.status,
      }),
    );
    return Response.json({ task });
  },
  [HTTP_METHOD.DELETE]: (_, url) => {
    state().tasks.deleteTask(
      resolveListId(url.searchParams.get('taskListId')),
      url.searchParams.get('taskId') ?? '',
    );
    return Response.json({ success: true });
  },
};

const taskListsRoute: Partial<Record<string, Handler>> = {
  [HTTP_METHOD.GET]: () => {
    const { tasks } = state();
    const taskLists = tasks.getTaskLists();
    return Response.json({
      taskLists,
      activeTaskCounts: Object.fromEntries(
        taskLists.map(list => [list.id, tasks.getTasks(list.id).length]),
      ),
    });
  },
  [HTTP_METHOD.POST]: async request => {
    const { title } = await readJson(request);
    return Response.json({ taskList: state().tasks.createTaskList(title) });
  },
  [HTTP_METHOD.PATCH]: async (request, url) => {
    const { title } = await readJson(request);
    const taskList = state().tasks.renameTaskList(
      url.searchParams.get('taskListId') ?? '',
      title,
    );
    return Response.json({ taskList });
  },
  [HTTP_METHOD.DELETE]: (_, url) => {
    state().tasks.deleteTaskList(url.searchParams.get('taskListId') ?? '');
    return Response.json({ success: true });
  },
};

const fileEntries = (files: DemoFile[], folder: string): FileEntry[] => {
  const prefix = folder ? `${folder}/` : '';
  const modified = new Date().toISOString();
  const entries = new Map<string, FileEntry>();
  files
    .filter(file => file.path.startsWith(prefix))
    .forEach(file => {
      const [name, ...rest] = file.path.slice(prefix.length).split('/');
      const path = `${prefix}${name}`;
      const existing = entries.get(path);
      if (rest.length === 0) {
        entries.set(path, {
          kind: FILE_ENTRY_KIND.FILE,
          name,
          path,
          size: file.content.length,
          modified,
          created: modified,
        });
      } else if (existing?.kind === FILE_ENTRY_KIND.FOLDER) {
        existing.itemCount += 1;
      } else {
        entries.set(path, {
          kind: FILE_ENTRY_KIND.FOLDER,
          name,
          path,
          itemCount: 1,
          modified,
          created: modified,
        });
      }
    });
  return [...entries.values()];
};

const fileExplorerRoutes = (
  files: DemoFile[],
  listPath: string,
  filePath: string,
): Record<string, Partial<Record<string, Handler>>> => ({
  [listPath]: {
    [HTTP_METHOD.GET]: (_, url) =>
      Response.json({
        entries: fileEntries(files, url.searchParams.get('path') ?? ''),
      }),
  },
  [filePath]: {
    [HTTP_METHOD.GET]: (_, url) => {
      const file = files.find(
        entry => entry.path === url.searchParams.get('path'),
      );
      return file
        ? new Response(file.content, {
            headers: { [CONTENT_TYPE_HEADER]: TEXT_CONTENT_TYPE },
          })
        : Response.json(
            { error: 'File not found' },
            { status: HTTP_STATUS_CODES.INVALID_PATH },
          );
    },
  },
});

const json =
  (body: () => unknown): Handler =>
  () =>
    Response.json(body());

// Paths missing here (uploads, sends, syncs, GitHub admin, shell, local
// machine, paid AI calls) answer 403 with DEMO_DISABLED_MESSAGE.
const ROUTES: Record<string, Partial<Record<string, Handler>>> = {
  [API_ENDPOINTS.TASKS]: tasksRoute,
  [API_ENDPOINTS.TASKS_LISTS]: taskListsRoute,
  [API_ENDPOINTS.TASKS_MOVE]: {
    [HTTP_METHOD.POST]: async request => {
      const body = await readJson(request);
      const task = state().tasks.moveTask(
        resolveListId(body.taskListId),
        body.taskId,
        body.previous ?? null,
      );
      return Response.json({ task });
    },
  },
  '/api/tasks/create': {
    [HTTP_METHOD.POST]: async request => {
      const { items = [], taskListId } = await readJson(request);
      const results = (items as string[]).map(title => ({
        title,
        success: true,
        taskId: state().tasks.createTask(resolveListId(taskListId), title).id,
      }));
      return Response.json({ results });
    },
  },
  [DEMO_KANBAN_BOARD_URL]: {
    [HTTP_METHOD.GET]: json(() => ({ state: state().kanban })),
    [HTTP_METHOD.PUT]: async request => {
      state().kanban = (await readJson(request)) as KanbanState;
      return Response.json({ success: true });
    },
  },
  [API_ENDPOINTS.JOURNAL_CONTACTS]: {
    [HTTP_METHOD.GET]: json(() => ({ contacts: DEMO_JOURNAL_CONTACTS })),
  },
  '/api/notepad': {
    [HTTP_METHOD.GET]: json(() => ({
      content: state().notepad.content,
      yjsState: null,
      updatedAt: state().notepad.updatedAt,
    })),
    // Last write wins; the demo has no second editor to conflict with.
    [HTTP_METHOD.POST]: async request => {
      const { content } = await readJson(request);
      const notepad = {
        content: content ?? '',
        updatedAt: new Date().toISOString(),
      };
      state().notepad = notepad;
      return Response.json({ ...notepad, yjsState: null });
    },
  },
  [API_ENDPOINTS.EVENT_CALENDARS]: {
    [HTTP_METHOD.GET]: json(() => ({ calendars: createEventCalendars() })),
  },
  [`${API_ENDPOINTS.EVENT_CALENDARS}/untracked`]: {
    [HTTP_METHOD.GET]: json(() => ({
      calendars: [],
      enumerationAvailable: true,
    })),
  },
  [`${API_ENDPOINTS.EVENT_CALENDARS}/sync-runs`]: {
    [HTTP_METHOD.GET]: json(() => ({ runs: [] })),
  },
  [API_ENDPOINTS.CALENDAR_EVENTS]: {
    [HTTP_METHOD.GET]: json(createCalendarEvents),
  },
  [API_ENDPOINTS.WEATHER]: {
    [HTTP_METHOD.GET]: json(() => ({
      success: true,
      weather: createWeather(),
    })),
  },
  [API_ENDPOINTS.BACKGROUND_TASKS]: {
    [HTTP_METHOD.GET]: json(() => ({ tasks: createBackgroundTasks() })),
  },
  [API_ENDPOINTS.NEWSPAPER]: {
    [HTTP_METHOD.GET]: json(createNewspaper),
  },
  [API_ENDPOINTS.TODO]: {
    [HTTP_METHOD.GET]: json(() => ({ rows: TODO_ROWS })),
  },
  [API_ENDPOINTS.API_KEYS]: {
    [HTTP_METHOD.GET]: json(() => ({ keys: API_KEYS })),
  },
  ...fileExplorerRoutes(CMS_FILES, API_ENDPOINTS.CMS, API_ENDPOINTS.CMS_FILE),
  ...fileExplorerRoutes(
    KNOWLEDGE_BASE_FILES,
    API_ENDPOINTS.KNOWLEDGE_BASE,
    API_ENDPOINTS.KNOWLEDGE_BASE_FILE,
  ),
  [API_ENDPOINTS.KNOWLEDGE_BASE_STATUS]: {
    [HTTP_METHOD.GET]: json(() => ({
      statuses: KNOWLEDGE_BASE_FILES.map(({ path }) => ({
        path,
        status: 'indexed',
      })),
    })),
  },
  '/api/chat': {
    [HTTP_METHOD.POST]: () =>
      new Response(CHAT_REPLY, {
        headers: { [CONTENT_TYPE_HEADER]: TEXT_CONTENT_TYPE },
      }),
  },
};

const EVENT_CALENDAR_SHARE_PATH = /^\/api\/event-calendars\/[^/]+\/share$/;

const demoShare = async (request: Request) => {
  const { emails = [] } = await readJson(request);
  return Response.json({
    results: (emails as string[]).map(email => ({ email, result: 'shared' })),
  });
};

// `pathname` is the path the client called, before the demo rewrite.
export const handleDemoApiRequest = (request: Request, pathname: string) => {
  const url = new URL(request.url);
  if (
    request.method === HTTP_METHOD.POST &&
    EVENT_CALENDAR_SHARE_PATH.test(pathname)
  ) {
    return demoShare(request);
  }
  const handler = ROUTES[pathname]?.[request.method];
  return handler ? handler(request, url) : disabled();
};
