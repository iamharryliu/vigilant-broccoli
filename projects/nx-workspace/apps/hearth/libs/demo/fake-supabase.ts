import type { SupabaseClient } from '@supabase/supabase-js';
import { DEMO_DISABLED_MESSAGE } from './demo-mode';
import {
  DEMO_TOKEN,
  DEMO_USER,
  DEMO_USERS,
  createSeed,
  type Row,
  type Store,
} from './seed';

type Result = {
  data: unknown;
  error: { message: string; code?: string } | null;
};
type Predicate = (row: Row) => boolean;
type Operation = 'select' | 'insert' | 'update' | 'upsert' | 'delete';
type Embed = { table: string; fk: string; kind: 'parent' | 'child' };

const SINGLE_ROW_ERROR = {
  message: 'JSON object requested, multiple (or no) rows returned',
  code: 'PGRST116',
};

const EMBEDS: Record<string, Record<string, Embed>> = {
  home_members: {
    homes: { table: 'homes', fk: 'home_id', kind: 'parent' },
  },
  where_is_items: {
    where_is_images: {
      table: 'where_is_images',
      fk: 'item_id',
      kind: 'child',
    },
    where_is_notes: {
      table: 'where_is_notes',
      fk: 'item_id',
      kind: 'child',
    },
  },
  home_docs: {
    home_doc_files: { table: 'home_doc_files', fk: 'doc_id', kind: 'child' },
  },
  price_items: {
    price_entries: { table: 'price_entries', fk: 'item_id', kind: 'child' },
  },
  receipts: {
    receipt_merchants: {
      table: 'receipt_merchants',
      fk: 'merchant_id',
      kind: 'parent',
    },
  },
};

const INSERT_DEFAULTS: Record<string, Row> = {
  home_members: { status: 'pending', role: 'HOME_MEMBER' },
  home_recurring_tasks: { list: 'home-tasks' },
  kitchen_project_items: { kind: 'COMPONENT', location: 'FRIDGE' },
  home_projects: { status: 'Todo' },
};

const SERIAL_ID_TABLES = new Set(['homes']);

const seedStore = (): Store => createSeed();

export const getServerStore = (): Store => {
  const holder = globalThis as { __hearthDemoStore?: Store };
  holder.__hearthDemoStore ??= seedStore();
  return holder.__hearthDemoStore;
};

const same = (a: unknown, b: unknown) => String(a) === String(b);

const compare = (a: unknown, b: unknown) => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  const left = typeof a === 'string' ? a : Number(a);
  const right = typeof b === 'string' ? b : Number(b);
  return left < right ? -1 : left > right ? 1 : 0;
};

const splitTopLevel = (columns: string) => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of columns) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

const project = (store: Store, table: string, row: Row, columns: string) => {
  const parts = splitTopLevel(columns);
  const selectsAll = parts.includes('*');
  const result: Row = selectsAll ? { ...row } : {};
  for (const part of parts) {
    const embedMatch = /^(\w+)\((.*)\)$/.exec(part);
    if (!embedMatch) {
      if (part !== '*') result[part] = row[part];
      continue;
    }
    const [, name, inner] = embedMatch;
    const embed = EMBEDS[table]?.[name];
    if (!embed) {
      result[name] = null;
      continue;
    }
    const related = (store[embed.table] ?? []).filter(candidate =>
      embed.kind === 'parent'
        ? same(candidate.id, row[embed.fk])
        : same(candidate[embed.fk], row.id),
    );
    const projected = related.map(item =>
      project(store, embed.table, item, inner),
    );
    result[name] = embed.kind === 'parent' ? (projected[0] ?? null) : projected;
  }
  return result;
};

const nextSerialId = (rows: Row[]) =>
  rows.reduce((max, row) => Math.max(max, Number(row.id)), 0) + 1;

const withDefaults = (table: string, rows: Row[], row: Row): Row => {
  const now = new Date().toISOString();
  return {
    id: SERIAL_ID_TABLES.has(table) ? nextSerialId(rows) : crypto.randomUUID(),
    created_at: now,
    updated_at: now,
    ...INSERT_DEFAULTS[table],
    ...row,
  };
};

const createBuilder = (store: Store, table: string, readOnly: boolean) => {
  let operation: Operation = 'select';
  let columns = '*';
  let returning = false;
  let payload: Row[] = [];
  let conflictColumns = ['id'];
  let singleMode: 'single' | 'maybe' | null = null;
  let limitCount: number | null = null;
  let rangeFrom = 0;
  const predicates: Predicate[] = [];
  const orderings: { column: string; ascending: boolean }[] = [];

  const matching = (rows: Row[]) =>
    rows.filter(row => predicates.every(predicate => predicate(row)));

  const upsertRow = (rows: Row[], row: Row) => {
    const existing = rows.find(candidate =>
      conflictColumns.every(column => same(candidate[column], row[column])),
    );
    if (existing) {
      Object.assign(existing, row, { updated_at: new Date().toISOString() });
      return existing;
    }
    const created = withDefaults(table, rows, row);
    rows.push(created);
    return created;
  };

  const mutate = (rows: Row[]): Row[] => {
    if (operation === 'insert') {
      const created = payload.map(row => withDefaults(table, rows, row));
      rows.push(...created);
      return created;
    }
    if (operation === 'upsert') return payload.map(row => upsertRow(rows, row));
    const affected = matching(rows);
    if (operation === 'update')
      for (const row of affected)
        Object.assign(row, payload[0], {
          updated_at: new Date().toISOString(),
        });
    if (operation === 'delete')
      store[table] = rows.filter(row => !affected.includes(row));
    return affected;
  };

  const shape = (affected: Row[]): Result => {
    const sorted = [...affected];
    for (const { column, ascending } of [...orderings].reverse())
      sorted.sort(
        (a, b) => compare(a[column], b[column]) * (ascending ? 1 : -1),
      );
    const end = limitCount === null ? undefined : rangeFrom + limitCount;
    const data = sorted
      .slice(rangeFrom, end)
      .map(row => project(store, table, row, columns));

    if (!singleMode) return { data, error: null };
    if (data.length === 1) return { data: data[0], error: null };
    if (singleMode === 'maybe' && data.length === 0)
      return { data: null, error: null };
    return { data: null, error: SINGLE_ROW_ERROR };
  };

  const execute = (): Result => {
    const isWrite = operation !== 'select';
    if (isWrite && readOnly)
      return { data: null, error: { message: DEMO_DISABLED_MESSAGE } };

    const affected = mutate((store[table] ??= []));
    return isWrite && !returning
      ? { data: null, error: null }
      : shape(affected);
  };

  const filter = (predicate: Predicate) => {
    predicates.push(predicate);
    return builder;
  };

  const builder = {
    select: (nextColumns = '*') => {
      columns = nextColumns;
      if (operation !== 'select') returning = true;
      return builder;
    },
    insert: (rows: Row | Row[]) => {
      operation = 'insert';
      payload = Array.isArray(rows) ? rows : [rows];
      return builder;
    },
    upsert: (rows: Row | Row[], options?: { onConflict?: string }) => {
      operation = 'upsert';
      payload = Array.isArray(rows) ? rows : [rows];
      if (options?.onConflict)
        conflictColumns = options.onConflict.split(',').map(c => c.trim());
      return builder;
    },
    update: (patch: Row) => {
      operation = 'update';
      payload = [patch];
      return builder;
    },
    delete: () => {
      operation = 'delete';
      return builder;
    },
    eq: (column: string, value: unknown) =>
      filter(row => same(row[column], value)),
    neq: (column: string, value: unknown) =>
      filter(row => !same(row[column], value)),
    gt: (column: string, value: unknown) =>
      filter(row => compare(row[column], value) > 0),
    gte: (column: string, value: unknown) =>
      filter(row => compare(row[column], value) >= 0),
    lt: (column: string, value: unknown) =>
      filter(row => compare(row[column], value) < 0),
    lte: (column: string, value: unknown) =>
      filter(row => compare(row[column], value) <= 0),
    is: (column: string, value: unknown) =>
      filter(row =>
        value === null ? row[column] == null : row[column] === value,
      ),
    in: (column: string, values: unknown[]) =>
      filter(row => values.some(value => same(row[column], value))),
    contains: (column: string, values: unknown[]) =>
      filter(
        row =>
          Array.isArray(row[column]) &&
          values.every(value => (row[column] as unknown[]).includes(value)),
      ),
    match: (query: Row) =>
      filter(row =>
        Object.entries(query).every(([column, value]) =>
          same(row[column], value),
        ),
      ),
    order: (column: string, options?: { ascending?: boolean }) => {
      orderings.push({ column, ascending: options?.ascending ?? true });
      return builder;
    },
    limit: (count: number) => {
      limitCount = count;
      return builder;
    },
    range: (from: number, to: number) => {
      rangeFrom = from;
      limitCount = to - from + 1;
      return builder;
    },
    single: () => {
      singleMode = 'single';
      return builder;
    },
    maybeSingle: () => {
      singleMode = 'maybe';
      return builder;
    },
    then: <T>(
      resolve: (result: Result) => T,
      reject?: (reason: unknown) => T,
    ) => Promise.resolve(execute()).then(resolve, reject),
  };
  return builder;
};

const demoDisabled = async () => ({
  data: null,
  error: { message: DEMO_DISABLED_MESSAGE },
});

const channel = () => {
  const handle: Record<string, unknown> = { presenceState: () => ({}) };
  for (const method of [
    'on',
    'subscribe',
    'send',
    'track',
    'untrack',
    'unsubscribe',
  ])
    handle[method] = () => handle;
  return handle;
};

type FakeOptions = {
  store: Store;
  accessToken?: string;
  readOnly?: boolean;
};

export const createFakeSupabase = ({
  store,
  accessToken = DEMO_TOKEN,
  readOnly = false,
}: FakeOptions) => {
  const session = {
    access_token: DEMO_TOKEN,
    refresh_token: DEMO_TOKEN,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: DEMO_USER,
  };
  const findUser = (userId: string) =>
    DEMO_USERS.find(user => user.id === userId) ?? null;

  return {
    from: (table: string) => createBuilder(store, table, readOnly),
    rpc: demoDisabled,
    channel,
    removeChannel: async () => 'ok',
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      getUser: async () =>
        accessToken === DEMO_TOKEN
          ? { data: { user: DEMO_USER }, error: null }
          : { data: { user: null }, error: { message: 'Unauthorized' } },
      refreshSession: async () => ({
        data: { session, user: DEMO_USER },
        error: null,
      }),
      onAuthStateChange: (
        callback: (event: string, session: unknown) => void,
      ) => {
        queueMicrotask(() => callback('INITIAL_SESSION', session));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
      setSession: async () => ({
        data: { session, user: DEMO_USER },
        error: null,
      }),
      signOut: async () => ({ error: null }),
      signInWithOAuth: demoDisabled,
      signUp: demoDisabled,
      admin: {
        listUsers: async () => ({
          data: { users: DEMO_USERS },
          error: null,
        }),
        getUserById: async (userId: string) => ({
          data: { user: findUser(userId) },
          error: null,
        }),
        updateUserById: async () => ({
          data: { user: DEMO_USER },
          error: null,
        }),
      },
    },
  } as unknown as SupabaseClient;
};

export const createServerFake = (accessToken: string) =>
  createFakeSupabase({ store: getServerStore(), accessToken });

export const createBrowserFake = () =>
  createFakeSupabase({ store: seedStore(), readOnly: true });
