'use client';

import { useCallback, useRef, useState } from 'react';
import { LANGUAGE_ORDER, type Language } from './language-learning-words';

const STORAGE_KEY = 'language-learning-mastered-by-language';
// Before mastery was per language, one list of English words covered them all.
const LEGACY_STORAGE_KEY = 'language-learning-mastered-words';
const FORMS_STORAGE_KEY = 'language-learning-mastered-forms';

// English headwords (lowercase) the learner has mastered, per language: "water"
// can be mastered in Swedish and still be under review in French.
export type MasteredByLanguage = Partial<Record<Language, string[]>>;

// Case-insensitive, like the seen list: the model may return "Hello" for a
// word first seen as "hello".
// The words as written in a language that were mastered, per English headword:
// sentences are coloured from these on the device, so no word list is sent to
// the model.
export type MasteredForms = Partial<Record<Language, Record<string, string[]>>>;

export const normalizeWord = (word: string) => word.trim().toLowerCase();

export const isMastered = (
  mastered: MasteredByLanguage,
  language: Language,
  word: string,
) => mastered[language]?.includes(normalizeWord(word)) ?? false;

const toWords = (value: unknown): string[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value
            .filter((word): word is string => typeof word === 'string')
            .map(normalizeWord),
        ),
      ]
    : [];

const readForms = (): MasteredForms => {
  try {
    return JSON.parse(localStorage.getItem(FORMS_STORAGE_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
};

// Every form mastered in the language, for matching sentence words.
export const formsOf = (forms: MasteredForms, language: Language) =>
  Object.values(forms[language] ?? {}).flat();

const readStored = (): MasteredByLanguage => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) ?? {};
      return Object.fromEntries(
        LANGUAGE_ORDER.map(language => [language, toWords(parsed[language])]),
      );
    }
    const legacy = toWords(
      JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) ?? '[]'),
    );
    return Object.fromEntries(
      LANGUAGE_ORDER.map(language => [language, legacy]),
    );
  } catch {
    return {};
  }
};

// Mastered words per language, kept per browser. Review skips a word once every
// shown language is mastered, and the Seen list and sentences mark them. The
// ref lets callbacks read the latest lists without re-creating on every change.
export const useMasteredWords = () => {
  const [mastered, setMastered] = useState<MasteredByLanguage>({});
  const masteredRef = useRef<MasteredByLanguage>({});
  const [forms, setForms] = useState<MasteredForms>({});
  const formsRef = useRef<MasteredForms>({});

  const commit = useCallback((next: MasteredByLanguage) => {
    masteredRef.current = next;
    setMastered(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode or blocked storage: the lists last for this visit only.
    }
  }, []);

  const hydrate = useCallback(() => {
    const stored = readStored();
    masteredRef.current = stored;
    setMastered(stored);
    formsRef.current = readForms();
    setForms(formsRef.current);
  }, []);

  // Marks the word as mastered in that language, or unmarks it when it already
  // is. `written` is how the word reads in that language, kept to colour it in
  // sentences.
  const toggle = useCallback(
    (language: Language, word: string, written: string[] = []) => {
      const key = normalizeWord(word);
      const current = masteredRef.current[language] ?? [];
      const isMarked = current.includes(key);
      commit({
        ...masteredRef.current,
        [language]: isMarked
          ? current.filter(entry => entry !== key)
          : [...current, key],
      });
      const { [key]: _removed, ...rest } = formsRef.current[language] ?? {};
      const nextForms = {
        ...formsRef.current,
        [language]: isMarked
          ? rest
          : { ...rest, [key]: written.map(normalizeWord).filter(Boolean) },
      };
      formsRef.current = nextForms;
      setForms(nextForms);
      try {
        localStorage.setItem(FORMS_STORAGE_KEY, JSON.stringify(nextForms));
      } catch {
        // Private mode or blocked storage: the forms last for this visit only.
      }
    },
    [commit],
  );

  return { mastered, masteredRef, forms, hydrate, toggle };
};
