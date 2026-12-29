'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'language-learning-seen-sort';

export const SEEN_SORT = {
  NEWEST: 'Newest',
  OLDEST: 'Oldest',
  ALPHABETICAL: 'A–Z',
} as const;
export type SeenSort = (typeof SEEN_SORT)[keyof typeof SEEN_SORT];

export const SEEN_SORT_OPTIONS: SeenSort[] = Object.values(SEEN_SORT);

const isSeenSort = (value: string | null): value is SeenSort =>
  SEEN_SORT_OPTIONS.some(option => option === value);

// `seen` is stored oldest first.
export const sortSeen = (seen: string[], sort: SeenSort) => {
  if (sort === SEEN_SORT.OLDEST) return [...seen];
  if (sort === SEEN_SORT.ALPHABETICAL)
    return [...seen].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' }),
    );
  return [...seen].reverse();
};

// The Seen tab's order, remembered per browser.
export const useSeenSort = () => {
  const [sort, setSort] = useState<SeenSort>(SEEN_SORT.NEWEST);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isSeenSort(saved)) setSort(saved);
    } catch {
      // Keep the default order when browser storage is unavailable.
    }
  }, []);

  const changeSort = (next: SeenSort) => {
    setSort(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The order still changes without persistence.
    }
  };

  return { sort, changeSort };
};
