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

const shuffle = <T>(items: T[]) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
};

// The session's review order: `order` without words no longer seen, then seen
// words it lacks (all of them on the first call, words learned since after
// that) in random order. Kept in memory only, so a reload reshuffles.
export const syncReviewOrder = (order: string[], seen: string[]) => {
  const kept = order.filter(word => seen.includes(word));
  return [...kept, ...shuffle(seen.filter(word => !kept.includes(word)))];
};

// The next word after `after` in `order` (wrapping) that is not yet mastered
// in every shown language, or undefined when each one is. Starts from the
// first when `after` is unset or no longer in the list.
export const nextReviewWord = (
  order: string[],
  mastered: MasteredByLanguage,
  languages: Language[],
  after?: string,
) => {
  const start = after ? order.indexOf(after) : -1;
  for (let step = 1; step <= order.length; step++) {
    const candidate = order[(start + step) % order.length];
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
  return shuffle(pool).slice(0, count);
};
