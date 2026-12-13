'use client';

import { useMemo } from 'react';
import {
  LANGUAGE,
  LANGUAGE_META,
  type Language,
} from './language-learning-words';

// Skips articles and particles, which are not worth a lookup. Chinese words
// are short by nature, so it only drops single characters (的, 了).
const MIN_WORD_LENGTH = 3;
const MIN_CHINESE_WORD_LENGTH = 2;

type Segment = { text: string; isLearnable: boolean };

const segmentSentence = (sentence: string, language: Language): Segment[] => {
  const minLength =
    language === LANGUAGE.CHINESE ? MIN_CHINESE_WORD_LENGTH : MIN_WORD_LENGTH;
  const segmenter = new Intl.Segmenter(LANGUAGE_META[language].code, {
    granularity: 'word',
  });
  return Array.from(segmenter.segment(sentence), ({ segment, isWordLike }) => ({
    text: segment,
    isLearnable: Boolean(isWordLike) && segment.length >= minLength,
  }));
};

type SentenceTextProps = {
  sentence: string;
  language: Language;
  onWordSelect: (word: string) => void;
  // Mastered words as written in this language; sentence words that are one of
  // them or an inflected form of one are drawn green.
  masteredForms?: string[];
};

// Inflected forms share a stem and differ in a short ending ("hus"/"huset",
// "läsa"/"läser"): a word matches a form when they share at least three letters
// and all but at most one letter of the shorter one, and the longer adds at most
// three. Chinese has no endings, so it matches exactly.
const MIN_STEM_LENGTH = 3;
const MAX_ENDING_LENGTH = 3;

const commonPrefixLength = (a: string, b: string) => {
  let length = 0;
  while (length < a.length && length < b.length && a[length] === b[length])
    length++;
  return length;
};

export const isFormOf = (word: string, form: string, language: Language) => {
  if (word === form) return true;
  if (language === LANGUAGE.CHINESE) return false;
  const stem = commonPrefixLength(word, form);
  return (
    stem >= MIN_STEM_LENGTH &&
    stem >= Math.min(word.length, form.length) - 1 &&
    Math.max(word.length, form.length) - stem <= MAX_ENDING_LENGTH
  );
};

const MASTERED_CLASS = 'text-green-600 dark:text-green-500';
const MASTERED_LABEL = 'Mastered word';

// Words are spans, not buttons: speak-on-select ignores selections that start
// or end in a button, and a drag across words must still read the selection.
export const SentenceText = ({
  sentence,
  language,
  onWordSelect,
  masteredForms = [],
}: SentenceTextProps) => {
  const segments = useMemo(
    () => segmentSentence(sentence, language),
    [sentence, language],
  );
  return (
    <>
      {segments.map(({ text, isLearnable }, index) => {
        if (!isLearnable) return text;
        const lowered = text.toLowerCase();
        const isMastered = masteredForms.some(form =>
          isFormOf(lowered, form, language),
        );
        return (
          <span
            key={index}
            role="button"
            tabIndex={0}
            title={isMastered ? MASTERED_LABEL : undefined}
            onClick={() => onWordSelect(text)}
            onKeyDown={event => {
              if (event.key === 'Enter') onWordSelect(text);
            }}
            className={`cursor-pointer underline decoration-gray-400/50 decoration-dotted underline-offset-4 hover:decoration-gray-500 dark:decoration-gray-500/50 dark:hover:decoration-gray-300 ${isMastered ? MASTERED_CLASS : ''}`}
          >
            {text}
          </span>
        );
      })}
    </>
  );
};
