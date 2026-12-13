'use client';

import { useEffect, useState } from 'react';
import {
  NEWSPAPER_LAYOUT,
  NewspaperList,
} from '@vigilant-broccoli/react-lib-higher-level';
import { SPINNER_SIZE, Spinner } from '@vigilant-broccoli/react-lib';
import { NewspaperResponse } from '@vigilant-broccoli/newspaper';
import { authFetch } from '../providers/auth-provider';

const NEWSPAPER_API = '/api/newspaper';
const LOADING_LABEL = 'Loading newspaper';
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

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <Spinner fill size={SPINNER_SIZE.XL} label={LOADING_LABEL} />
      </div>
    );
  }

  return (
    <NewspaperList
      data={data}
      loading={false}
      error={error}
      layout={NEWSPAPER_LAYOUT.SUBSCRIBED}
    />
  );
};
