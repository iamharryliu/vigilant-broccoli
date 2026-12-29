'use client';

import { LanguageLearning } from '@vigilant-broccoli/react-lib-language-learning';
import { authFetch } from '../../../libs/auth';

export const LanguageLearningComponent = () => (
  <LanguageLearning authFetch={authFetch} />
);
