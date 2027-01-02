// Stored values keyed by storage key, as in a snapshot's `data`.
export type SnapshotData = Record<string, string>;

type Json = unknown;
type JsonObject = Record<string, Json>;

const isObject = (value: Json): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sameKind = (a: Json, b: Json) =>
  (Array.isArray(a) && Array.isArray(b)) || (isObject(a) && isObject(b));

const equal = (a: Json, b: Json) => JSON.stringify(a) === JSON.stringify(b);

const parse = (value: string | undefined): Json => {
  if (value === undefined) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    // Some hooks store a bare string, such as the user language.
    return value;
  }
};

const emptyLike = (value: Json) => (Array.isArray(value) ? [] : {});

// Applies what `current` changed since `base` onto `stored`. Lists gain the
// entries `current` added and lose the ones it removed, keeping `stored`'s
// order with additions at the end (the seen list is oldest first); objects
// merge per key; anything else takes `current` when it changed.
const mergeJson = (stored: Json, base: Json, current: Json): Json => {
  if (Array.isArray(stored) && Array.isArray(current)) {
    const baseList = Array.isArray(base) ? base : [];
    const has = (list: Json[], entry: Json) =>
      list.some(other => equal(other, entry));
    const kept = stored.filter(
      entry => !has(baseList, entry) || has(current, entry),
    );
    const added = current.filter(
      entry => !has(baseList, entry) && !has(kept, entry),
    );
    return [...kept, ...added];
  }
  if (isObject(stored) && isObject(current)) {
    const baseObject = isObject(base) ? base : {};
    const keys = new Set([
      ...Object.keys(stored),
      ...Object.keys(baseObject),
      ...Object.keys(current),
    ]);
    return Object.fromEntries(
      [...keys].flatMap(key => {
        const next = mergeValue(stored[key], baseObject[key], current[key]);
        return next === undefined ? [] : [[key, next]];
      }),
    );
  }
  return current;
};

const mergeValue = (stored: Json, base: Json, current: Json): Json => {
  if (equal(current, base)) return stored;
  if (current === undefined) return undefined;
  if (stored !== undefined && sameKind(stored, current))
    return mergeJson(stored, base ?? emptyLike(current), current);
  return current;
};

// Combines one device's snapshot into the cloud copy: `base` is the data that
// device last synced (empty on its first sync, so its words join the cloud's),
// `current` is what it holds now and `stored` is the cloud copy.
export const mergeSnapshotData = (
  stored: SnapshotData,
  base: SnapshotData,
  current: SnapshotData,
): SnapshotData => {
  const keys = new Set([
    ...Object.keys(stored),
    ...Object.keys(base),
    ...Object.keys(current),
  ]);
  return Object.fromEntries(
    [...keys].flatMap(key => {
      if (current[key] === base[key])
        return stored[key] === undefined ? [] : [[key, stored[key]]];
      if (current[key] === undefined) return [];
      const storedValue = parse(stored[key]);
      const currentValue = parse(current[key]);
      // Settings stored as bare strings or numbers: the latest save wins.
      if (storedValue === undefined || !sameKind(storedValue, currentValue))
        return [[key, current[key]]];
      const merged = mergeJson(
        storedValue,
        parse(base[key]) ?? emptyLike(currentValue),
        currentValue,
      );
      return [[key, JSON.stringify(merged)]];
    }),
  );
};

export const isSameData = (a: SnapshotData, b: SnapshotData) =>
  Object.keys(a).length === Object.keys(b).length &&
  Object.entries(a).every(([key, value]) => b[key] === value);
