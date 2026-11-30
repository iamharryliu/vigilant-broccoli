'use client';

import { useCallback, useState } from 'react';

const STORAGE_KEY = 'language-learning-speech-speed';

export const DEFAULT_SPEECH_SPEED = 0.75;
export const SPEECH_SPEEDS = [0.5, 0.75, 1, 1.5, 1.75, 2];

const readStored = (): number => {
  try {
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    return SPEECH_SPEEDS.includes(stored) ? stored : DEFAULT_SPEECH_SPEED;
  } catch {
    return DEFAULT_SPEECH_SPEED;
  }
};

// Playback speed for all spoken words and sentences, kept per browser. It is
// applied as the audio element's playbackRate, so cached clips replay at any
// speed without a new request.
export const useSpeechSpeed = () => {
  const [speed, setSpeed] = useState(DEFAULT_SPEECH_SPEED);

  const hydrate = useCallback(() => setSpeed(readStored()), []);

  const update = useCallback((next: number) => {
    setSpeed(next);
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Private mode or blocked storage: the choice lasts for this visit only.
    }
  }, []);

  return { speed, hydrate, update };
};
