// Every hook in this lib stores under this prefix, so a new one is carried
// without listing it here.
const STORAGE_PREFIX = 'language-learning-';
const FORMAT = 'vigilant-broccoli-language-learning';
const VERSION = 1;
const FILENAME_PREFIX = 'language-learning';

// The raw stored strings, so each hook's own parsing and legacy handling
// applies on import exactly as it does on load.
export type LanguageLearningSnapshot = {
  format: typeof FORMAT;
  version: typeof VERSION;
  exportedAt: string;
  data: Record<string, string>;
};

const storedKeys = () =>
  Array.from({ length: localStorage.length }, (_, index) =>
    localStorage.key(index),
  ).filter((key): key is string => key?.startsWith(STORAGE_PREFIX) ?? false);

export const createSnapshot = (): LanguageLearningSnapshot => ({
  format: FORMAT,
  version: VERSION,
  exportedAt: new Date().toISOString(),
  data: Object.fromEntries(
    storedKeys().map(key => [key, localStorage.getItem(key) ?? '']),
  ),
});

export const snapshotFilename = (snapshot: LanguageLearningSnapshot) =>
  `${FILENAME_PREFIX}-${snapshot.exportedAt.slice(0, 10)}.json`;

// Returns null for anything that is not an export from this view.
export const parseSnapshot = (
  text: string,
): LanguageLearningSnapshot | null => {
  try {
    const parsed = JSON.parse(text);
    if (
      parsed?.format !== FORMAT ||
      parsed.version !== VERSION ||
      typeof parsed.data !== 'object' ||
      parsed.data === null
    )
      return null;
    return {
      ...parsed,
      data: Object.fromEntries(
        Object.entries(parsed.data).filter(
          (entry): entry is [string, string] =>
            entry[0].startsWith(STORAGE_PREFIX) && typeof entry[1] === 'string',
        ),
      ),
    };
  } catch {
    return null;
  }
};

// Replaces, not merges: keys absent from the file are removed so the device
// ends up matching the exporting one.
export const restoreSnapshot = (snapshot: LanguageLearningSnapshot) => {
  storedKeys().forEach(key => localStorage.removeItem(key));
  Object.entries(snapshot.data).forEach(([key, value]) =>
    localStorage.setItem(key, value),
  );
};
