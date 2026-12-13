'use client';

import { Card, MonospaceText, Text } from '@vigilant-broccoli/react-lib';
import { useEffect, useState } from 'react';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { authFetch } from '../../../libs/auth';

export const PublicIpComponent = () => {
  const [publicIp, setPublicIp] = useState<string>('');
  const [localIp, setLocalIp] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchIpAddresses = async () => {
      try {
        setLoading(true);

        const [publicIpResponse, localIpResponse] = await Promise.all([
          authFetch(API_ENDPOINTS.PUBLIC_IP)
            .then(res => res.json())
            .catch(() => ({
              success: false,
              error: 'Failed to fetch public IP',
            })),
          authFetch(API_ENDPOINTS.LOCAL_IP)
            .then(res => res.json())
            .catch(() => ({
              success: false,
              error: 'Failed to fetch local IP',
            })),
        ]);

        if (publicIpResponse.success) {
          setPublicIp(publicIpResponse.ip);
        }

        if (localIpResponse.success) {
          setLocalIp(localIpResponse.ip);
        }

        if (!publicIpResponse.success && !localIpResponse.success) {
          setError('Failed to fetch data');
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
        setLoading(false);
        console.error('Fetch error:', err);
      }
    };

    fetchIpAddresses();
  }, []);

  if (error) {
    return (
      <Card className="w-full">
        <div className="flex flex-col gap-4 p-4">
          <Text size="5" weight="bold">
            IP Addresses
          </Text>
          <Text color="red">{error}</Text>
        </div>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex justify-between items-center gap-3">
          <Text size="5" weight="bold">
            Public IP:
          </Text>
          <MonospaceText text={publicIp} loading={loading} />
        </div>

        <div className="flex justify-between items-center gap-3">
          <Text size="5" weight="bold">
            Local IP:
          </Text>
          <MonospaceText text={localIp} loading={loading} />
        </div>
      </div>
    </Card>
  );
};
