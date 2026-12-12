'use client';

import { useMemo } from 'react';
import {
  LANGUAGE,
  LANGUAGE_META,
  type Language,
} from '../../constants/language-learning-words';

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
};

// Words are spans, not buttons: speak-on-select ignores selections that start
// or end in a button, and a drag across words must still read the selection.
export const SentenceText = ({
  sentence,
  language,
  onWordSelect,
}: SentenceTextProps) => {
  const segments = useMemo(
    () => segmentSentence(sentence, language),
    [sentence, language],
  );

  return (
    <>
      {segments.map(({ text, isLearnable }, index) =>
        isLearnable ? (
          <span
            key={index}
            role="button"
            tabIndex={0}
            onClick={() => onWordSelect(text)}
            onKeyDown={event => {
              if (event.key === 'Enter') onWordSelect(text);
            }}
            className="cursor-pointer underline decoration-gray-400/50 decoration-dotted underline-offset-4 hover:decoration-gray-500 dark:decoration-gray-500/50 dark:hover:decoration-gray-300"
          >
            {text}
          </span>
        ) : (
          text
        ),
      )}
    </>
  );
};
