import { normalizeWord } from './use-mastered-words';

// The next seen word after `after` (wrapping, oldest first) that is not
// mastered, or undefined when every seen word is. Starts from the oldest when
// `after` is unset or no longer in the list.
export const nextReviewWord = (
  seen: string[],
  mastered: string[],
  after?: string,
) => {
  const start = after ? seen.indexOf(after) : -1;
  for (let step = 1; step <= seen.length; step++) {
    const candidate = seen[(start + step) % seen.length];
    if (!mastered.includes(normalizeWord(candidate))) return candidate;
  }
  return undefined;
};
