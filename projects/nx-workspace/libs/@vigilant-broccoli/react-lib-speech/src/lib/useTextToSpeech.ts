'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TtsProvider } from '@vigilant-broccoli/audio';
import { HTTP_HEADERS, HTTP_METHOD } from '@vigilant-broccoli/common-js';

const TEXT_TO_SPEECH_ENDPOINT = '/api/text-to-speech';
const ERROR_EMPTY_TEXT = 'Please enter text to convert';
const ERROR_SPEECH = 'Failed to generate speech';
const CACHE_LIMIT = 200;
const CACHE_KEY_SEPARATOR = '\u0000';
const AUDIO_EVENT = { ENDED: 'ended', ERROR: 'error' } as const;

// Module-level so every hook instance shares it and it survives remounts.
// Insertion order doubles as recency: a hit re-inserts, the oldest is evicted.
const audioCache = new Map<string, Blob>();
// Clips being prefetched, so `speak` can wait for one instead of re-requesting.
const pendingAudio = new Map<string, Promise<void>>();

const remember = (key: string, blob: Blob) => {
  audioCache.set(key, blob);
  if (audioCache.size > CACHE_LIMIT)
    audioCache.delete(audioCache.keys().next().value as string);
};

type UseTextToSpeechOptions = {
  authFetch: (
    input: RequestInfo | URL,
    init?: RequestInit,
  ) => Promise<Response>;
  // The route must answer `{ text, voiceId?, languageCode?, provider? }` with audio.
  endpoint?: string;
  autoPlay?: boolean;
  voiceId?: string;
  // Keeps generated audio in memory so repeating the same text, voice and
  // language replays it without another (billable) request.
  cacheAudio?: boolean;
};

type SpeakOptions = {
  voiceId?: string;
  playbackRate?: number;
  languageCode?: string;
  provider?: TtsProvider;
};

export type UseTextToSpeechResult = {
  audioUrl: string | null;
  error: string | null;
  isLoading: boolean;
  // Resolves once the clip finishes playing, fails, or is replaced or stopped.
  speak: (text: string, options?: SpeakOptions) => Promise<void>;
  // Caches a clip without playing it; needs `cacheAudio`.
  prefetch: (text: string, options?: SpeakOptions) => Promise<void>;
  stop: () => void;
};

export const useTextToSpeech = ({
  authFetch,
  endpoint = TEXT_TO_SPEECH_ENDPOINT,
  autoPlay = true,
  voiceId,
  cacheAudio = false,
}: UseTextToSpeechOptions): UseTextToSpeechResult => {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const requestAbortRef = useRef<AbortController | null>(null);
  // Settles the playing clip's `speak` when it is cut short, since a paused
  // clip fires no `ended`.
  const endPlaybackRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    requestAbortRef.current?.abort();
    requestAbortRef.current = null;
    endPlaybackRef.current?.();
    endPlaybackRef.current = null;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  }, []);

  const releaseAudioUrl = useCallback(() => {
    if (!audioUrlRef.current) return;

    URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stop();
      releaseAudioUrl();
    };
  }, [releaseAudioUrl, stop]);

  const toRequest = useCallback(
    (text: string, speakOptions?: SpeakOptions) => ({
      cacheKey: [
        endpoint,
        speakOptions?.voiceId || voiceId || '',
        speakOptions?.provider ?? '',
        speakOptions?.languageCode ?? '',
        text,
      ].join(CACHE_KEY_SEPARATOR),
      init: {
        method: HTTP_METHOD.POST,
        headers: { ...HTTP_HEADERS.CONTENT_TYPE.JSON },
        body: JSON.stringify({
          text,
          voiceId: speakOptions?.voiceId || voiceId,
          ...(speakOptions?.provider && { provider: speakOptions.provider }),
          ...(speakOptions?.languageCode && {
            languageCode: speakOptions.languageCode,
          }),
        }),
      },
    }),
    [endpoint, voiceId],
  );

  const speak = useCallback(
    async (text: string, speakOptions?: SpeakOptions) => {
      const trimmedText = text.trim();
      if (!trimmedText) {
        setError(ERROR_EMPTY_TEXT);
        return;
      }

      stop();
      releaseAudioUrl();
      setAudioUrl(null);
      setIsLoading(true);
      setError(null);

      const abortController = new AbortController();
      requestAbortRef.current = abortController;

      const { cacheKey, init } = toRequest(trimmedText, speakOptions);

      try {
        // A prefetch of this clip may still be in flight; wait for it instead
        // of requesting (and paying for) the same audio twice.
        if (cacheAudio) await pendingAudio.get(cacheKey);
        // Replaced or stopped while waiting; the prefetch ignores the signal.
        if (abortController.signal.aborted) return;
        let blob = cacheAudio ? audioCache.get(cacheKey) : undefined;
        if (blob) {
          audioCache.delete(cacheKey);
          audioCache.set(cacheKey, blob);
        } else {
          const response = await authFetch(endpoint, {
            ...init,
            signal: abortController.signal,
          });

          if (!response.ok) {
            const errorData = await response
              .json()
              .catch(() => ({ error: ERROR_SPEECH }));
            setError(errorData.error || ERROR_SPEECH);
            return;
          }

          blob = await response.blob();
          if (cacheAudio) remember(cacheKey, blob);
        }

        const nextAudioUrl = URL.createObjectURL(blob);
        audioUrlRef.current = nextAudioUrl;
        setAudioUrl(nextAudioUrl);
        setIsLoading(false);

        if (autoPlay) {
          const audio = new Audio(nextAudioUrl);
          if (speakOptions?.playbackRate)
            audio.playbackRate = speakOptions.playbackRate;
          audioRef.current = audio;
          const ended = new Promise<void>(resolve => {
            endPlaybackRef.current = resolve;
            audio.addEventListener(AUDIO_EVENT.ENDED, () => resolve());
            audio.addEventListener(AUDIO_EVENT.ERROR, () => resolve());
          });
          await audio.play();
          await ended;
          if (audioRef.current === audio) endPlaybackRef.current = null;
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }

        setError(ERROR_SPEECH);
      } finally {
        // A newer `speak` that replaced this one owns the loading state now.
        if (requestAbortRef.current === abortController)
          requestAbortRef.current = null;
        if (requestAbortRef.current === null) setIsLoading(false);
      }
    },
    [
      authFetch,
      autoPlay,
      cacheAudio,
      endpoint,
      releaseAudioUrl,
      stop,
      toRequest,
    ],
  );

  // Fetches a clip into the cache without playing it or touching the current
  // playback, so a later `speak` of the same text starts at once.
  const prefetch = useCallback(
    async (text: string, speakOptions?: SpeakOptions) => {
      const trimmedText = text.trim();
      if (!cacheAudio || !trimmedText) return;
      const { cacheKey, init } = toRequest(trimmedText, speakOptions);
      if (audioCache.has(cacheKey) || pendingAudio.has(cacheKey)) return;

      const request = (async () => {
        try {
          const response = await authFetch(endpoint, init);
          if (response.ok) remember(cacheKey, await response.blob());
        } catch {
          // Best effort: `speak` requests the clip itself when this fails.
        } finally {
          pendingAudio.delete(cacheKey);
        }
      })();
      pendingAudio.set(cacheKey, request);
      await request;
    },
    [authFetch, cacheAudio, endpoint, toRequest],
  );

  return {
    audioUrl,
    error,
    isLoading,
    speak,
    prefetch,
    stop,
  };
};
