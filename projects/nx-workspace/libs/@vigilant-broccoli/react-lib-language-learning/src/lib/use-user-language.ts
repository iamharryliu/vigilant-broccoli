'use client';

import { useCallback, useRef, useState } from 'react';
import {
  LANGUAGE,
  LANGUAGE_ORDER,
  type Language,
} from './language-learning-words';

const STORAGE_KEY = 'language-learning-user-language';

export const DEFAULT_USER_LANGUAGE: Language = LANGUAGE.ENGLISH;

const readStored = (): Language => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return (
      LANGUAGE_ORDER.find(language => language === stored) ??
      DEFAULT_USER_LANGUAGE
    );
  } catch {
    return DEFAULT_USER_LANGUAGE;
  }
};

// The learner's own language, kept per browser. Its word heads the view and it
// is left out of the studied rows. The ref lets the word request read the
// latest choice without re-creating.
export const useUserLanguage = () => {
  const [userLanguage, setUserLanguage] = useState<Language>(
    DEFAULT_USER_LANGUAGE,
  );
  const userLanguageRef = useRef<Language>(DEFAULT_USER_LANGUAGE);

  const hydrate = useCallback(() => {
    userLanguageRef.current = readStored();
    setUserLanguage(userLanguageRef.current);
  }, []);

  const update = useCallback((next: Language) => {
    userLanguageRef.current = next;
    setUserLanguage(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode or blocked storage: the choice lasts for this visit only.
    }
  }, []);

  return { userLanguage, userLanguageRef, hydrate, update };
};
