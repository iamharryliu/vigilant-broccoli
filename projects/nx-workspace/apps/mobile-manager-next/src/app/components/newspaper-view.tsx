'use client';

import { useEffect, useState } from 'react';
import {
  NEWSPAPER_LAYOUT,
  NewspaperList,
} from '@vigilant-broccoli/react-lib-higher-level';
import { NewspaperResponse } from '@vigilant-broccoli/newspaper';
import { authFetch } from '../providers/auth-provider';

const NEWSPAPER_API = '/api/newspaper';
const FETCH_ERROR = 'Failed to fetch the newspaper';

export const NewspaperView = () => {
  const [data, setData] = useState<NewspaperResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authFetch(NEWSPAPER_API)
      .then(response => {
        if (!response.ok) throw new Error(FETCH_ERROR);
        return response.json() as Promise<NewspaperResponse>;
      })
      .then(setData)
      .catch(() => setError(FETCH_ERROR))
      .finally(() => setLoading(false));
  }, []);

  return (
    <NewspaperList
      data={data}
      loading={loading}
      error={error}
      layout={NEWSPAPER_LAYOUT.SUBSCRIBED}
    />
  );
};
