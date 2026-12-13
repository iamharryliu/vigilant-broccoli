'use client';

import { useEffect, useState } from 'react';
import { OPEN_TYPE, type QuickLink } from '@vigilant-broccoli/common-js';
import { authFetch } from '../../../libs/auth';
import type { JournalContact } from '../../lib/journal-contacts';
import { API_ENDPOINTS } from '../constants/api-endpoints';

const SUBGROUP = 'Phone numbers';

const toLink = ({ provider, number }: JournalContact): QuickLink => ({
  label: `${provider} · ${number}`,
  target: number,
  type: OPEN_TYPE.COPY,
  subgroup: SUBGROUP,
});

// Phone numbers from the owner's journal as copy links: empty until loaded and
// when the journal has none. `enabled` holds the request back until its
// surface is shown, such as a dialog opening, and asks again each time it turns on.
export const useJournalContactLinks = (enabled = true) => {
  const [links, setLinks] = useState<QuickLink[]>([]);

  useEffect(() => {
    if (!enabled) return;
    authFetch(API_ENDPOINTS.JOURNAL_CONTACTS)
      .then(response => (response.ok ? response.json() : { contacts: [] }))
      .then(data => setLinks((data.contacts as JournalContact[]).map(toLink)))
      .catch(() => setLinks([]));
  }, [enabled]);

  return links;
};
