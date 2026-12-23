'use client';

import { LanguageLearning } from '@vigilant-broccoli/react-lib-language-learning';
import { authFetch } from '../providers/auth-provider';

export const LanguageLearningView = () => (
  <LanguageLearning authFetch={authFetch} />
);
