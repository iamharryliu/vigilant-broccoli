'use client';

import { useJournalContactLinks as useSharedJournalContactLinks } from '@vigilant-broccoli/react-lib-quick-links';
import { authFetch } from '../../../libs/auth';
import { API_ENDPOINTS } from '../constants/api-endpoints';

const fetchContacts = () => authFetch(API_ENDPOINTS.JOURNAL_CONTACTS);

export const useJournalContactLinks = (enabled = true) =>
  useSharedJournalContactLinks({ fetchContacts, enabled });
