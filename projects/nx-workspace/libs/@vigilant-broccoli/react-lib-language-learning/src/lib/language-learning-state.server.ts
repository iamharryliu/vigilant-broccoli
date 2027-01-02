import type { SupabaseClient } from '@supabase/supabase-js';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { mergeSnapshotData, type SnapshotData } from './snapshot-merge';

const STATE_COLUMNS = 'data, updated_at';
const UPDATED_AT_COLUMN = 'updated_at';
// A save that loses the race re-reads and merges again; past this it fails and
// the device retries on its next sync.
const MAX_SAVE_ATTEMPTS = 3;

export type LanguageLearningStateStore = {
  // The admin client behind the route's own sign-in check.
  client: SupabaseClient;
  table: string;
  // Column values identifying the single state row, which the migration seeds.
  match: Record<string, string>;
};

type StateRow = { data: SnapshotData | null; updated_at: string };

export type LanguageLearningStateRequest = {
  // The data this device last synced; omitted on its first sync.
  base?: SnapshotData;
  data: SnapshotData;
};

const isData = (value: unknown): value is SnapshotData =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every(entry => typeof entry === 'string');

const internalError = (message: string) =>
  Response.json(
    { error: message },
    { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
  );

// Answers `POST /api/language-learning/state` with the cloud copy after merging
// in the device's changes; the app checks sign-in first.
export const handleStateRequest = async (
  store: LanguageLearningStateStore,
  request: Request,
): Promise<Response> => {
  const { base = {}, data } =
    (await request.json()) as LanguageLearningStateRequest;
  if (!isData(data) || !isData(base))
    return Response.json(
      { error: 'Invalid request' },
      { status: HTTP_STATUS_CODES.BAD_REQUEST },
    );

  const { client, table, match } = store;
  for (let attempt = 0; attempt < MAX_SAVE_ATTEMPTS; attempt++) {
    const { data: row, error } = await client
      .from(table)
      .select(STATE_COLUMNS)
      .match(match)
      .single<StateRow>();
    if (error) return internalError(error.message);

    const merged = mergeSnapshotData(row.data ?? {}, base, data);
    // Only updates when no other device saved since the read.
    const { data: saved, error: saveError } = await client
      .from(table)
      .update({ data: merged, updated_at: new Date().toISOString() })
      .match(match)
      .eq(UPDATED_AT_COLUMN, row.updated_at)
      .select(STATE_COLUMNS);
    if (saveError) return internalError(saveError.message);
    if (saved && saved.length > 0) return Response.json({ data: merged });
  }
  return Response.json(
    { error: 'Concurrent saves' },
    { status: HTTP_STATUS_CODES.CONFLICT },
  );
};
