'use client';

import { useCallback, useEffect, useRef } from 'react';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import {
  createSnapshot,
  restoreData,
  SYNC_BASE_STORAGE_KEY,
} from './data-transfer';
import {
  isSameData,
  mergeSnapshotData,
  type SnapshotData,
} from './snapshot-merge';

// Waits for a burst of changes (a word loading, a few mastered toggles) to end.
const SYNC_DELAY_MS = 1500;

type SyncFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

const readBase = (): SnapshotData | undefined => {
  try {
    const stored = localStorage.getItem(SYNC_BASE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : undefined;
  } catch {
    return undefined;
  }
};

const writeBase = (data: SnapshotData) => {
  try {
    localStorage.setItem(SYNC_BASE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Blocked storage: the next sync sends everything as new, which only adds.
  }
};

// Keeps this device's stored values in step with the cloud copy. Each sync
// sends what changed since the last one (against the stored base), so the
// server combines both devices' new words and still applies removals. It runs
// on open, when the page becomes visible again and after local changes; a
// failed sync (offline, signed out, demo) leaves the device as it is and the
// next one catches up. `onRemoteChange` re-reads storage into the hooks.
export const useCloudSync = ({
  authFetch,
  endpoint,
  onRemoteChange,
}: {
  authFetch: SyncFetch;
  endpoint: string;
  onRemoteChange: () => void;
}) => {
  const isSyncing = useRef(false);
  const isQueued = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onRemoteChangeRef = useRef(onRemoteChange);
  onRemoteChangeRef.current = onRemoteChange;
  const syncRef = useRef<() => Promise<void>>(async () => undefined);

  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void syncRef.current(), SYNC_DELAY_MS);
  }, []);

  const sync = useCallback(async () => {
    if (isSyncing.current) {
      isQueued.current = true;
      return;
    }
    isSyncing.current = true;
    try {
      const sent = createSnapshot().data;
      const res = await authFetch(endpoint, {
        method: HTTP_METHOD.POST,
        body: JSON.stringify({ base: readBase(), data: sent }),
      });
      if (!res.ok) return;
      const { data: cloud } = (await res.json()) as { data: SnapshotData };
      // Changes made while the request was out are replayed onto the cloud copy.
      const local = createSnapshot().data;
      const next = mergeSnapshotData(cloud, sent, local);
      writeBase(cloud);
      if (!isSameData(next, local)) {
        restoreData(next);
        onRemoteChangeRef.current();
      }
      if (!isSameData(next, cloud)) isQueued.current = true;
    } catch {
      // Offline or a bad response: the base is unchanged, so nothing is lost.
    } finally {
      isSyncing.current = false;
      if (isQueued.current) {
        isQueued.current = false;
        schedule();
      }
    }
  }, [authFetch, endpoint, schedule]);
  syncRef.current = sync;

  // For local changes: skipped when nothing differs from the last sync.
  const requestSync = useCallback(() => {
    const base = readBase();
    if (base && isSameData(createSnapshot().data, base)) return;
    schedule();
  }, [schedule]);

  useEffect(() => {
    sync();
    const syncWhenVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', syncWhenVisible);
    return () => {
      document.removeEventListener('visibilitychange', syncWhenVisible);
      clearTimeout(timer.current);
    };
  }, [sync]);

  return { requestSync };
};
