import { createClient } from '@supabase/supabase-js';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import { getSupabaseUrl } from '@vigilant-broccoli/infrastructure';

// Same tables and row shape as tasks-next's database mode (its
// libs/db-tasks.ts), so rows added here appear in tasks.vigilant-broccoli.app.
const TABLE = { LISTS: 'app_task_lists', TASKS: 'app_tasks' } as const;
const DEFAULT_LIST_TITLE = 'My Tasks';
const POSITION_STEP = 1;

type ListRow = { id: string; title: string };

const unwrap = <T>({
  data,
  error,
}: {
  data: T | null;
  error: { message: string } | null;
}) => {
  if (error) throw new Error(error.message);
  return data as T;
};

const getClient = () =>
  createClient(
    getSupabaseUrl(),
    getEnvironmentVariable('SUPABASE_SECRET_KEY'),
    { auth: { persistSession: false } },
  );

// The tools stay off wherever this is unset (the Vercel deploys), so only the
// local instance can write to the owner's tasks.
export const getTasksOwnerEmail = () => process.env.TASKS_OWNER_EMAIL || null;

// The first list is the main one; a new user's first request creates it.
const getLists = async (email: string): Promise<ListRow[]> => {
  const supabase = getClient();
  const lists = unwrap<ListRow[]>(
    await supabase
      .from(TABLE.LISTS)
      .select('id, title')
      .eq('user_email', email)
      .order('created_at'),
  );
  if (lists.length > 0) return lists;
  return [
    unwrap<ListRow>(
      await supabase
        .from(TABLE.LISTS)
        .insert({ user_email: email, title: DEFAULT_LIST_TITLE })
        .select('id, title')
        .single(),
    ),
  ];
};

export const listTaskLists = async (email: string) =>
  (await getLists(email)).map(list => list.title);

export const addTask = async (
  email: string,
  title: string,
  listTitle?: string,
) => {
  const lists = await getLists(email);
  const list = listTitle
    ? lists.find(l => l.title.toLowerCase() === listTitle.trim().toLowerCase())
    : lists[0];
  if (!list) {
    throw new Error(
      `No task list named "${listTitle}". Existing lists: ${lists.map(l => l.title).join(', ')}`,
    );
  }
  const supabase = getClient();
  const [first] = unwrap<{ position: number }[]>(
    await supabase
      .from(TABLE.TASKS)
      .select('position')
      .eq('user_email', email)
      .eq('list_id', list.id)
      .order('position')
      .limit(1),
  );
  unwrap(
    await supabase.from(TABLE.TASKS).insert({
      list_id: list.id,
      user_email: email,
      title,
      status: 'needsAction',
      completed_at: null,
      position: (first?.position ?? POSITION_STEP) - POSITION_STEP,
    }),
  );
  return list.title;
};

export const removeTask = async (
  email: string,
  title: string,
  listTitle?: string,
) => {
  const lists = await getLists(email);
  const list = listTitle
    ? lists.find(l => l.title.toLowerCase() === listTitle.trim().toLowerCase())
    : undefined;
  if (listTitle && !list) {
    throw new Error(
      `No task list named "${listTitle}". Existing lists: ${lists.map(l => l.title).join(', ')}`,
    );
  }
  const query = getClient()
    .from(TABLE.TASKS)
    .delete()
    .eq('user_email', email)
    .eq('status', 'needsAction')
    .ilike('title', title.replace(/[%_\\]/g, '\\$&'));
  const removed = unwrap<{ id: string }[]>(
    await (list ? query.eq('list_id', list.id) : query).select('id'),
  );
  if (removed.length === 0) throw new Error(`No pending task "${title}"`);
  return removed.length;
};
