'use client';

import {
  Button,
  CardContainer,
  Switch,
  Text,
} from '@vigilant-broccoli/react-lib';
import { HTTP_HEADERS, HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { useCallback, useEffect, useState } from 'react';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { authFetch } from '../../../libs/auth';

const TITLE = 'Network Audit';
const POLL_MS = 10000;
const FETCH_ERROR = 'Failed to load network audit status';
const REFRESH_LABEL = 'Refresh now';
const REFRESHING_LABEL = 'Refreshing…';
const NETALERTX_URL = 'https://netalertx.vigilant-broccoli.internal';
const OPEN_LABEL = 'Open Network Audit';
// local-manager-next's page, not this zone's: the card is iframed on the
// manager's origin, so the top window navigates there.
const MANAGER_NETWORK_AUDIT_PATH = '/network-audit';

const openNetworkAuditPage = () => {
  (window.top ?? window).location.href = MANAGER_NETWORK_AUDIT_PATH;
};

interface NetworkAuditStatus {
  enabled: boolean;
  running: boolean;
  lastRunAt: string | null;
  lastError: string | null;
  lastDeviceCount: number | null;
  intervalSeconds: number;
}

const describeLastRun = (status: NetworkAuditStatus) => {
  if (status.lastError) return `Last sync failed: ${status.lastError}`;
  if (!status.lastRunAt) return 'No sync yet';
  const time = new Date(status.lastRunAt).toLocaleTimeString();
  return `Last sync ${time} · ${status.lastDeviceCount ?? 0} devices`;
};

export const NetworkAuditComponent = () => {
  const [status, setStatus] = useState<NetworkAuditStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(async (body?: object) => {
    try {
      const res = await authFetch(
        API_ENDPOINTS.NETWORK_AUDIT,
        body
          ? {
              method: HTTP_METHOD.POST,
              headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
              body: JSON.stringify(body),
            }
          : undefined,
      );
      if (!res.ok) throw new Error(FETCH_ERROR);
      setStatus(await res.json());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : FETCH_ERROR);
    }
  }, []);

  useEffect(() => {
    request();
    const interval = setInterval(request, POLL_MS);
    return () => clearInterval(interval);
  }, [request]);

  return (
    <CardContainer title={TITLE}>
      {error && (
        <Text size="2" color="red">
          {error}
        </Text>
      )}
      {status && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Text size="2" weight="medium">
                Scheduled sync
              </Text>
              <Text size="1" color="gray" as="p">
                Every {status.intervalSeconds / 60} min · feeds{' '}
                <a
                  href={NETALERTX_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  NetAlertX
                </a>
              </Text>
            </div>
            <Switch
              checked={status.enabled}
              onCheckedChange={enabled => request({ enabled })}
              aria-label="Scheduled sync"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Text size="1" color="gray">
              {describeLastRun(status)}
            </Text>
            <Button
              size="sm"
              variant="secondary"
              disabled={status.running}
              onClick={() => request({ refresh: true })}
            >
              {status.running ? REFRESHING_LABEL : REFRESH_LABEL}
            </Button>
          </div>
          <Button size="sm" onClick={openNetworkAuditPage}>
            {OPEN_LABEL}
          </Button>
        </div>
      )}
    </CardContainer>
  );
};
