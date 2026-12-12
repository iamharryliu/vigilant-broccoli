'use client';

import { useCallback, useRef, useState } from 'react';
import {
  LANGUAGE_ORDER,
  type Language,
} from '../constants/language-learning-words';

const STORAGE_KEY = 'language-learning-autoplay-languages';

const readStored = (): Language[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? LANGUAGE_ORDER.filter(language => parsed.includes(language))
      : [];
  } catch {
    return [];
  }
};

// Languages whose word is spoken as soon as it loads, kept per browser. The
// ref lets the playback effect read the latest set without re-running on it.
export const useAutoplayLanguages = () => {
  const [autoplay, setAutoplay] = useState<Language[]>([]);
  const autoplayRef = useRef<Language[]>([]);

  const hydrate = useCallback(() => {
    const stored = readStored();
    autoplayRef.current = stored;
    setAutoplay(stored);
  }, []);

  const toggle = useCallback((language: Language) => {
    const next = LANGUAGE_ORDER.filter(l =>
      l === language
        ? !autoplayRef.current.includes(l)
        : autoplayRef.current.includes(l),
    );
    autoplayRef.current = next;
    setAutoplay(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode or blocked storage: the choice lasts for this visit only.
    }
  }, []);

  return { autoplay, autoplayRef, hydrate, toggle };
};
