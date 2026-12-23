import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { WhereIsItem, WhereIsRoom } from '../../lib/types';
import {
  ROUTES,
  WHERE_IS_ENDPOINT,
  WHERE_IS_ROOMS_ENDPOINT,
} from '../../lib/routes';
import { WHERE_IS_TAB } from '../../lib/where-is-tabs';

export type WhereIsSearchEntry = {
  label: string;
  href: string;
  kind: 'storage-area' | 'room';
};

/**
 * One search entry per storage area and room of the selected home. Refetched
 * when the home changes and when entering or leaving Storage Manager, where the data
 * is edited.
 */
export const useWhereIsSearchEntries = (): WhereIsSearchEntry[] => {
  const session = useAuth();
  const { selectedHomeId } = useHome();
  const onWhereIs = usePathname().startsWith(ROUTES.WHERE_IS);
  const [entries, setEntries] = useState<WhereIsSearchEntry[]>([]);
  const token = session?.access_token ?? '';

  useEffect(() => {
    if (!token || selectedHomeId === null) return;
    let cancelled = false;
    Promise.all([
      fetch(`${WHERE_IS_ENDPOINT}?homeId=${selectedHomeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(res => (res.ok ? res.json() : [])),
      fetch(`${WHERE_IS_ROOMS_ENDPOINT}?homeId=${selectedHomeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(res => (res.ok ? res.json() : [])),
    ]).then(([items, rooms]) => {
      if (cancelled) return;
      setEntries([
        ...(items as WhereIsItem[]).map(({ id, title }) => ({
          label: title,
          href: ROUTES.WHERE_IS_DASHBOARD_ITEM(id),
          kind: 'storage-area' as const,
        })),
        // Rooms have no page of their own; the hash only keeps each href
        // (the search result id) unique.
        ...(rooms as WhereIsRoom[]).map(({ id, name }) => ({
          label: name,
          href: `${ROUTES.WHERE_IS_TAB(WHERE_IS_TAB.ROOMS)}#room-${id}`,
          kind: 'room' as const,
        })),
      ]);
    });
    return () => {
      cancelled = true;
    };
  }, [token, selectedHomeId, onWhereIs]);

  return entries;
};
