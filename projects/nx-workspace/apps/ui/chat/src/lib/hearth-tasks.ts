import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import { getSupabaseUrl } from '@vigilant-broccoli/infrastructure';

// Mirrors hearth's `home_recurring_tasks` one-off rows (its
// src/lib/one-off-task.ts and task-lists.ts).
const TABLE = {
  HOMES: 'homes',
  MEMBERS: 'home_members',
  TASKS: 'home_recurring_tasks',
  COMPLETIONS: 'home_recurring_task_completions',
} as const;
export const HEARTH_LIST = {
  HOME_TASKS: 'home-tasks',
  KITCHEN_TASKS: 'kitchen-tasks',
  GROCERY: 'grocery',
} as const;
export type HearthList = (typeof HEARTH_LIST)[keyof typeof HEARTH_LIST];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const DAY_MS = 24 * 60 * 60 * 1000;
const USERS_PAGE_SIZE = 200;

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

const findUserId = async (supabase: SupabaseClient, email: string) => {
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: USERS_PAGE_SIZE,
    });
    if (error) throw new Error(error.message);
    const user = data.users.find(u => u.email?.toLowerCase() === email);
    if (user) return user.id;
    if (data.users.length < USERS_PAGE_SIZE) {
      throw new Error(`No Hearth user for ${email}`);
    }
  }
};

type HomeRow = { id: number; name: string };

// The owner's homes plus the ones they were accepted into.
const findHomes = async (supabase: SupabaseClient, userId: string) => {
  const owned = unwrap<HomeRow[]>(
    await supabase
      .from(TABLE.HOMES)
      .select('id, name')
      .eq('user_id', userId)
      .order('id'),
  );
  const memberships = unwrap<{ home_id: number }[]>(
    await supabase
      .from(TABLE.MEMBERS)
      .select('home_id')
      .eq('user_id', userId)
      .eq('status', 'accepted'),
  );
  const memberIds = memberships
    .map(m => m.home_id)
    .filter(id => !owned.some(home => home.id === id));
  const joined =
    memberIds.length > 0
      ? unwrap<HomeRow[]>(
          await supabase
            .from(TABLE.HOMES)
            .select('id, name')
            .in('id', memberIds)
            .order('id'),
        )
      : [];
  return [...owned, ...joined];
};

// Exact name first, so "238 Galloway Rd" never resolves to its "Unit 21" home.
const pickHome = (homes: HomeRow[], requested?: string) => {
  const wanted = (requested || process.env.HEARTH_DEFAULT_HOME || '')
    .trim()
    .toLowerCase();
  const home = wanted
    ? (homes.find(h => h.name.toLowerCase() === wanted) ??
      homes.find(h => h.name.toLowerCase().includes(wanted)))
    : homes[0];
  if (!home) {
    throw new Error(
      `No Hearth home matches "${wanted}". Homes: ${homes.map(h => h.name).join(', ')}`,
    );
  }
  return home;
};

export const addHearthItem = async (
  email: string,
  list: HearthList,
  title: string,
  homeName?: string,
) => {
  const supabase = createClient(
    getSupabaseUrl(),
    getEnvironmentVariable('SUPABASE_SECRET_KEY'),
    { auth: { persistSession: false } },
  );
  const home = pickHome(
    await findHomes(supabase, await findUserId(supabase, email)),
    homeName,
  );
  const [last] = unwrap<{ position: number }[]>(
    await supabase
      .from(TABLE.TASKS)
      .select('position')
      .eq('home_id', home.id)
      .eq('list', list)
      .order('position', { ascending: false })
      .limit(1),
  );
  unwrap(
    await supabase.from(TABLE.TASKS).insert({
      home_id: home.id,
      list,
      title,
      days: ALL_DAYS,
      // Yesterday (UTC) is pending in every timezone and never shows as missed.
      once_date: new Date(Date.now() - DAY_MS).toISOString().slice(0, 10),
      position: (last?.position ?? 0) + 1,
    }),
  );
  return home.name;
};

// Archives pending one-off items, as Hearth's own delete does: completed items
// stay as history and recurring tasks are left alone.
export const removeHearthItem = async (
  email: string,
  list: HearthList,
  title: string,
  homeName?: string,
) => {
  const supabase = createClient(
    getSupabaseUrl(),
    getEnvironmentVariable('SUPABASE_SECRET_KEY'),
    { auth: { persistSession: false } },
  );
  const home = pickHome(
    await findHomes(supabase, await findUserId(supabase, email)),
    homeName,
  );
  const candidates = unwrap<{ id: string; title: string }[]>(
    await supabase
      .from(TABLE.TASKS)
      .select('id, title')
      .eq('home_id', home.id)
      .eq('list', list)
      .not('once_date', 'is', null)
      .is('archived_at', null)
      .ilike('title', title.replace(/[%_\\]/g, '\\$&')),
  );
  const done = unwrap<{ task_id: string }[]>(
    await supabase
      .from(TABLE.COMPLETIONS)
      .select('task_id')
      .in(
        'task_id',
        candidates.map(c => c.id),
      ),
  ).map(c => c.task_id);
  const pending = candidates.filter(c => !done.includes(c.id));
  if (pending.length === 0) {
    throw new Error(`No pending "${title}" in ${list} of ${home.name}`);
  }
  unwrap(
    await supabase
      .from(TABLE.TASKS)
      .update({ archived_at: new Date().toISOString() })
      .in(
        'id',
        pending.map(p => p.id),
      )
      .eq('home_id', home.id),
  );
  return { homeName: home.name, count: pending.length };
};
