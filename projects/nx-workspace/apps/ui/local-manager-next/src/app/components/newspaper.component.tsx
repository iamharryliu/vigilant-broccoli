'use client';

import {
  NEWSPAPER_LAYOUT,
  NewspaperLayout,
  NewspaperList,
} from '@vigilant-broccoli/react-lib-higher-level';
import { NewspaperResponse } from '@vigilant-broccoli/newspaper';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { usePolledResource } from '../hooks/usePolledResource';

const POLL_INTERVAL_MS = 30 * 60 * 1000;

export const NewspaperComponent = ({
  layout = NEWSPAPER_LAYOUT.SPLIT,
}: {
  layout?: NewspaperLayout;
}) => {
  const { data, loading, error } = usePolledResource<NewspaperResponse>({
    endpoint: API_ENDPOINTS.NEWSPAPER,
    intervalMs: POLL_INTERVAL_MS,
    errorMessage: 'Failed to fetch the newspaper',
  });

  return (
    <NewspaperList
      data={data}
      loading={loading}
      error={error}
      layout={layout}
    />
  );
};
