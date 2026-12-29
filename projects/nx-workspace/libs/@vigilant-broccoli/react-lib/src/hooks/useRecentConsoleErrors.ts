'use client';

import { useCallback, useEffect, useRef } from 'react';

type RecentConsoleErrorsOptions = { maxCount: number; maxLength: number };

const formatArg = (arg: unknown): string => {
  if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
  if (typeof arg === 'string') return arg;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
};

// Keeps the last `maxCount` console.error calls, uncaught errors and unhandled
// rejections from mount on, so a report can attach what went wrong before it.
// Mount it once per app: each instance wraps console.error again.
export function useRecentConsoleErrors({
  maxCount,
  maxLength,
}: RecentConsoleErrorsOptions) {
  const errorsRef = useRef<string[]>([]);

  useEffect(() => {
    const record = (args: unknown[]) => {
      const text = args.map(formatArg).join(' ').slice(0, maxLength);
      errorsRef.current = [...errorsRef.current, text].slice(-maxCount);
    };
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      record(args);
      originalError(...args);
    };
    const onError = (event: ErrorEvent) =>
      record([event.error ?? event.message]);
    const onRejection = (event: PromiseRejectionEvent) =>
      record(['Unhandled rejection:', event.reason]);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      console.error = originalError;
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [maxCount, maxLength]);

  return useCallback(() => errorsRef.current, []);
}
