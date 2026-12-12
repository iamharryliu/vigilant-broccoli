'use client';

import { useCallback, useRef, useState } from 'react';

const STORAGE_KEY = 'language-learning-mastered-words';

// Case-insensitive, like the seen list: the model may return "Hello" for a
// word first seen as "hello".
export const normalizeWord = (word: string) => word.trim().toLowerCase();

const readStored = (): string[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((word): word is string => typeof word === 'string')
      : [];
  } catch {
    return [];
  }
};

// English words (lowercase) marked as mastered, kept per browser. Review skips
// them and the Seen list marks them. The ref lets callbacks read the latest
// list without re-creating on every change.
export const useMasteredWords = () => {
  const [mastered, setMastered] = useState<string[]>([]);
  const masteredRef = useRef<string[]>([]);

  const commit = useCallback((next: string[]) => {
    masteredRef.current = next;
    setMastered(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode or blocked storage: the list lasts for this visit only.
    }
  }, []);

  const hydrate = useCallback(() => {
    const stored = readStored();
    masteredRef.current = stored;
    setMastered(stored);
  }, []);

  // Marks the word as mastered, or unmarks it when it already is.
  const toggle = useCallback(
    (word: string) => {
      const key = normalizeWord(word);
      commit(
        masteredRef.current.includes(key)
          ? masteredRef.current.filter(entry => entry !== key)
          : [...masteredRef.current, key],
      );
    },
    [commit],
  );

  return { mastered, masteredRef, hydrate, toggle };
};
