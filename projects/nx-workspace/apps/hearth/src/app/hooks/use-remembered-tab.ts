import { useCallback, useEffect, useState } from 'react';

/**
 * Tab state that survives a refresh via localStorage under `storageKey`.
 * The first tab renders first and the remembered one applies after mount, so
 * server and client markup match.
 */
export const useRememberedTab = <T extends string>(
  storageKey: string,
  tabs: readonly T[],
) => {
  const [tab, setTabState] = useState<T>(tabs[0]);

  useEffect(() => {
    const stored = tabs.find(
      known => known === localStorage.getItem(storageKey),
    );
    if (stored) setTabState(stored);
  }, [storageKey, tabs]);

  const setTab = useCallback(
    (value: string) => {
      // Store the matching constant, not the raw value, so only a known tab
      // id ever reaches localStorage.
      const known = tabs.find(id => id === value);
      if (!known) return;
      setTabState(known);
      localStorage.setItem(storageKey, known);
    },
    [storageKey, tabs],
  );

  return [tab, setTab] as const;
};
