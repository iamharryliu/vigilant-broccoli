// An embed loaded with `?storage=database` keeps its tasks in the app's
// database instead of Google Tasks; the embedder picks, because the frame's
// own storage is partitioned and cannot remember a choice. Absent or unknown
// values mean Google.
export const EMBED_STORAGE = {
  PARAM: 'storage',
  // `?storageSelect=1` shows a storage select in the frame's header, so the
  // embedder's users can switch between the two stores from inside the frame.
  SELECT_PARAM: 'storageSelect',
  SELECT_ENABLED: '1',
  GOOGLE: 'google',
  DATABASE: 'database',
  // The frame's own partitioned browser storage, separate per embedder.
  LOCAL: 'local',
} as const;

export type EmbedStorage =
  | typeof EMBED_STORAGE.GOOGLE
  | typeof EMBED_STORAGE.DATABASE
  | typeof EMBED_STORAGE.LOCAL;

export const toEmbedStorage = (value: unknown): EmbedStorage =>
  value === EMBED_STORAGE.DATABASE || value === EMBED_STORAGE.LOCAL
    ? value
    : EMBED_STORAGE.GOOGLE;
