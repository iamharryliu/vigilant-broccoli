'use client';

import { useCallback, useRef, useState } from 'react';
import { LANGUAGE_ORDER, type Language } from './language-learning-words';

const STORAGE_KEY = 'language-learning-review-focus';

export const REVIEW_FOCUS_ALL = 'All';
export type ReviewFocus = typeof REVIEW_FOCUS_ALL | Language;

const readStored = (): ReviewFocus => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return (
      LANGUAGE_ORDER.find(language => language === stored) ?? REVIEW_FOCUS_ALL
    );
  } catch {
    return REVIEW_FOCUS_ALL;
  }
};

// The languages whose mastery decides what Review shows: the focus language, or
// every shown one for "All" and when the focus language has been turned off.
export const reviewLanguages = (
  focus: ReviewFocus,
  visible: Language[],
): Language[] =>
  focus !== REVIEW_FOCUS_ALL && visible.includes(focus) ? [focus] : visible;

// The language Review is scoped to, kept per browser. The ref lets callbacks
// read the latest choice without re-creating on every change.
export const useReviewFocus = () => {
  const [focus, setFocus] = useState<ReviewFocus>(REVIEW_FOCUS_ALL);
  const focusRef = useRef<ReviewFocus>(REVIEW_FOCUS_ALL);

  const hydrate = useCallback(() => {
    focusRef.current = readStored();
    setFocus(focusRef.current);
  }, []);

  const update = useCallback((next: ReviewFocus) => {
    focusRef.current = next;
    setFocus(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode or blocked storage: the choice lasts for this visit only.
    }
  }, []);

  return { focus, focusRef, hydrate, update };
};
