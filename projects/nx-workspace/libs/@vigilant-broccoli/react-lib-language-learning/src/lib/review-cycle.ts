import type { Language } from './language-learning-words';
import {
  isMastered,
  normalizeWord,
  type MasteredByLanguage,
} from './use-mastered-words';

// Whether any of the shown languages still has the word to learn.
export const needsReview = (
  word: string,
  mastered: MasteredByLanguage,
  languages: Language[],
) => languages.some(language => !isMastered(mastered, language, word));

// The next seen word after `after` (wrapping, oldest first) that is not yet
// mastered in every shown language, or undefined when each one is. Starts from
// the oldest when `after` is unset or no longer in the list.
export const nextReviewWord = (
  seen: string[],
  mastered: MasteredByLanguage,
  languages: Language[],
  after?: string,
) => {
  const start = after ? seen.indexOf(after) : -1;
  for (let step = 1; step <= seen.length; step++) {
    const candidate = seen[(start + step) % seen.length];
    if (needsReview(candidate, mastered, languages)) return candidate;
  }
  return undefined;
};

// Up to `count` random seen words that are not mastered in one language (its
// list is `mastered`), leaving out `current`, for a review sentence in that
// language to work in.
export const pickReviewWords = (
  seen: string[],
  mastered: string[],
  current: string,
  count: number,
) => {
  const pool = seen.filter(
    word =>
      !mastered.includes(normalizeWord(word)) &&
      normalizeWord(word) !== normalizeWord(current),
  );
  for (let index = pool.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  return pool.slice(0, count);
};
