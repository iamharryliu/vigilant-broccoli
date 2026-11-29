'use client';

import { createI18n } from '@vigilant-broccoli/react-lib';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import sv from './sv.json';
import zhCN from './zh-CN.json';

const DEFAULT_LOCALE = 'en';

// Pages that mount their own `I18nProvider` read this key on mount, so the
// language picked in settings carries into them.
const LOCALE_STORAGE_KEY = 'hearth:locale';

// Alphabetical by the label shown in the language select.
export const LANGUAGE_OPTIONS = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
  { id: 'sv', label: 'Svenska' },
  { id: 'zh-CN', label: '简体中文' },
];

const i18n = createI18n({
  defaultLocale: DEFAULT_LOCALE,
  dictionaries: { [DEFAULT_LOCALE]: en, es, fr, sv, 'zh-CN': zhCN },
  storageKey: LOCALE_STORAGE_KEY,
});

// Named exports rather than destructuring: the server layout imports
// `I18nProvider` across this client boundary, which cannot see destructured
// export names.
export const I18nProvider = i18n.I18nProvider;
export const useI18n = i18n.useI18n;
export const useTranslation = i18n.useTranslation;
