'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, HardDrive, LucideIcon } from 'lucide-react';
import { Card, Skeleton, Text } from '@vigilant-broccoli/react-lib';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { authFetch } from '../../../libs/auth';
import { usePollingInterval } from '../hooks/usePollingInterval';

const DISK_SPACE_POLL_INTERVAL_MS = 30000;
const SPEED_TEST_POLL_INTERVAL_MS = 30000;
const ICON_SIZE = 16;

const StatRow = ({
  Icon,
  label,
  value,
  loading,
}: {
  Icon: LucideIcon;
  label: string;
  value: string;
  loading: boolean;
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-2">
      <Icon size={ICON_SIZE} className="text-muted-foreground" />
      <Text size="2" weight="bold">
        {label}
      </Text>
    </div>
    {loading ? (
      <Skeleton className="h-6 w-24" />
    ) : (
      <Text size="2">{value}</Text>
    )}
  </div>
);

// Free disk space and internet speed, each polled every 30 seconds.
export const MachineStatsComponent = () => {
  const [diskAvailable, setDiskAvailable] = useState('');
  const [diskLoading, setDiskLoading] = useState(true);
  const [downloadSpeed, setDownloadSpeed] = useState('');
  const [uploadSpeed, setUploadSpeed] = useState('');
  const [speedLoading, setSpeedLoading] = useState(true);

  const fetchDiskSpace = async () => {
    try {
      setDiskLoading(true);
      const response = await authFetch(API_ENDPOINTS.DISK_SPACE);
      if (!response.ok) {
        throw new Error('Failed to fetch disk space');
      }
      const data = await response.json();
      setDiskAvailable(data.available);
    } catch (err) {
      console.error('Disk space error:', err);
    } finally {
      setDiskLoading(false);
    }
  };

  usePollingInterval(fetchDiskSpace, DISK_SPACE_POLL_INTERVAL_MS);

  const fetchSpeedTest = async () => {
    try {
      setSpeedLoading(true);
      const response = await authFetch(API_ENDPOINTS.SPEED_TEST);
      if (!response.ok) {
        throw new Error('Failed to fetch speed test');
      }
      const data = await response.json();
      setDownloadSpeed(data.downloadSpeed);
      setUploadSpeed(data.uploadSpeed);
    } catch (err) {
      console.error('Speed test error:', err);
    } finally {
      setSpeedLoading(false);
    }
  };

  usePollingInterval(fetchSpeedTest, SPEED_TEST_POLL_INTERVAL_MS);

  return (
    <Card className="w-full">
      <div className="flex flex-col gap-3 p-4">
        <StatRow
          Icon={HardDrive}
          label="Available disk space"
          value={diskAvailable}
          loading={diskLoading}
        />
        <StatRow
          Icon={ArrowDown}
          label="Download"
          value={downloadSpeed}
          loading={speedLoading}
        />
        <StatRow
          Icon={ArrowUp}
          label="Upload"
          value={uploadSpeed}
          loading={speedLoading}
        />
      </div>
    </Card>
  );
};
