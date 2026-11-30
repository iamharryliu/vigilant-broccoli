'use client';

import { useCallback, useState } from 'react';
import {
  LANGUAGE_ORDER,
  type Language,
} from '../constants/language-learning-words';

const STORAGE_KEY = 'language-learning-visible-languages';

const readStored = (): Language[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!Array.isArray(parsed)) return LANGUAGE_ORDER;
    return LANGUAGE_ORDER.filter(language => parsed.includes(language));
  } catch {
    return LANGUAGE_ORDER;
  }
};

// Languages shown per word, kept per browser. An empty list is a valid choice.
export const useVisibleLanguages = () => {
  const [visible, setVisible] = useState<Language[]>(LANGUAGE_ORDER);

  const hydrate = useCallback(() => setVisible(readStored()), []);

  const update = useCallback((next: Language[]) => {
    const languages = LANGUAGE_ORDER.filter(language =>
      next.includes(language),
    );
    setVisible(languages);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(languages));
    } catch {
      // Private mode or blocked storage: the choice lasts for this visit only.
    }
  }, []);

  return { visible, hydrate, update };
};
