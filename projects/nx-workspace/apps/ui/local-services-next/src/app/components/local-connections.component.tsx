'use client';

import {
  Badge,
  CardContainer,
  StatusCardList,
  StatusCardListItem,
  Text,
  CardSkeleton,
} from '@vigilant-broccoli/react-lib';
import { useEffect, useState } from 'react';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { CONNECTION_SCOPE } from '../constants/network-monitor';
import { authFetch } from '../../../libs/auth';

const TITLE = 'Local Connections';
const REFRESH_MS = 15000;
const FETCH_ERROR = 'Failed to fetch local connections';
const EMPTY_MESSAGE = 'No established LAN or loopback connections';
const LAN_LABEL_SUFFIX = 'LAN';

type LocalScope =
  typeof CONNECTION_SCOPE.PRIVATE | typeof CONNECTION_SCOPE.LOOPBACK;

interface LocalConnection {
  pid: number;
  name: string;
  localIp: string;
  localPort: number;
  remoteIp: string;
  remotePort: number;
  scope: LocalScope;
}

const SCOPE_COLOR: Record<LocalScope, 'amber' | 'gray'> = {
  [CONNECTION_SCOPE.PRIVATE]: 'amber',
  [CONNECTION_SCOPE.LOOPBACK]: 'gray',
};

const toItem = (c: LocalConnection): StatusCardListItem => ({
  id: `${c.pid}-${c.localPort}-${c.remoteIp}:${c.remotePort}`,
  label: `${c.name} → ${c.remoteIp}:${c.remotePort}`,
  badges: (
    <Badge color={SCOPE_COLOR[c.scope]} size="1">
      {c.scope}
    </Badge>
  ),
  children: (
    <Text size="1" color="gray">
      PID: <Text className="font-mono">{c.pid}</Text> · local{' '}
      <Text className="font-mono">
        {c.localIp}:{c.localPort}
      </Text>
    </Text>
  ),
});

export const LocalConnectionsComponent = () => {
  const [connections, setConnections] = useState<LocalConnection[] | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConnections = async () => {
    try {
      const res = await authFetch(
        API_ENDPOINTS.NETWORK_MONITOR_LOCAL_CONNECTIONS,
      );
      if (!res.ok) throw new Error(FETCH_ERROR);
      const data = await res.json();
      setConnections(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : FETCH_ERROR);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
    const interval = setInterval(fetchConnections, REFRESH_MS);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <CardSkeleton title={TITLE} rows={4} />;

  if (error) {
    return (
      <CardContainer title={TITLE}>
        <Text color="red">{error}</Text>
      </CardContainer>
    );
  }

  const lanCount = (connections ?? []).filter(
    c => c.scope === CONNECTION_SCOPE.PRIVATE,
  ).length;

  return (
    <CardContainer
      title={`${TITLE}${connections ? ` (${connections.length}, ${lanCount} ${LAN_LABEL_SUFFIX})` : ''}`}
      fill
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <StatusCardList
          items={(connections ?? []).map(toItem)}
          emptyMessage={EMPTY_MESSAGE}
        />
      </div>
    </CardContainer>
  );
};
