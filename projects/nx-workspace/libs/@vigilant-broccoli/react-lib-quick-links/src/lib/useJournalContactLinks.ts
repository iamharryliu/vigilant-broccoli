'use client';

import { useEffect, useState } from 'react';
import {
  OPEN_TYPE,
  type JournalContact,
  type QuickLink,
} from '@vigilant-broccoli/common-js';

const SUBGROUP = 'Phone numbers';

const toLink = ({ provider, number }: JournalContact): QuickLink => ({
  label: `${provider} · ${number}`,
  target: number,
  type: OPEN_TYPE.COPY,
  subgroup: SUBGROUP,
});

type UseJournalContactLinksOptions = {
  /** Signed-in fetch of the app's endpoint answering `{ contacts: JournalContact[] }`; must be a stable reference. */
  fetchContacts: () => Promise<Response>;
  /** Holds the request back until its surface is shown; asks again each time it turns on. */
  enabled?: boolean;
};

// Phone numbers from the owner's journal as copy links: empty until loaded and
// when the journal has none.
export const useJournalContactLinks = ({
  fetchContacts,
  enabled = true,
}: UseJournalContactLinksOptions) => {
  const [links, setLinks] = useState<QuickLink[]>([]);

  useEffect(() => {
    if (!enabled) return;
    fetchContacts()
      .then(response => (response.ok ? response.json() : { contacts: [] }))
      .then(data => setLinks((data.contacts as JournalContact[]).map(toLink)))
      .catch(() => setLinks([]));
  }, [enabled, fetchContacts]);

  return links;
};
