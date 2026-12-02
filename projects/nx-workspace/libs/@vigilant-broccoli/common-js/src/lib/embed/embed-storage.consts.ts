// An embed loaded with `?storage=database` keeps its tasks in the app's
// database instead of Google Tasks; the embedder picks, because the frame's
// own storage is partitioned and cannot remember a choice. Absent or unknown
// values mean Google.
export const EMBED_STORAGE = {
  PARAM: 'storage',
  GOOGLE: 'google',
  DATABASE: 'database',
} as const;

export type EmbedStorage = (typeof EMBED_STORAGE)[keyof typeof EMBED_STORAGE];

export const toEmbedStorage = (value: unknown): EmbedStorage =>
  value === EMBED_STORAGE.DATABASE
    ? EMBED_STORAGE.DATABASE
    : EMBED_STORAGE.GOOGLE;
