'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

import {
  Input,
  Select,
  SettingsGroup,
  SettingsRow,
  Text,
  ThemePreferenceControl,
} from '@vigilant-broccoli/react-lib';
import {
  CONTENT_TYPE_HEADER,
  HTTP_METHOD,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import { useAuth } from '../providers/auth-provider';
import { supabase } from '../../../libs/supabase';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import { USER_SETTINGS_SECTION } from '../../lib/user-settings-sections';
import { LANGUAGE_OPTIONS, useI18n } from '../i18n';

const USER_API = '/api/user';
const FEEDBACK_RESET_MS = 1500;
const DISPLAY_NAME_DEBOUNCE_MS = 800;

export default function UserPage() {
  usePageTitle(PAGE_TITLES.USER);
  const session = useAuth();
  const { t, locale, setLocale } = useI18n();
  const initialDisplayName =
    (session?.user.user_metadata?.display_name as string) ?? '';
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const lastSavedName = useRef(initialDisplayName.trim());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [userIdCopied, setUserIdCopied] = useState(false);

  const handleCopyUserId = async () => {
    if (!session?.user.id) return;
    await navigator.clipboard.writeText(session.user.id);
    setUserIdCopied(true);
    setTimeout(() => setUserIdCopied(false), FEEDBACK_RESET_MS);
  };

  const accessToken = session?.access_token;

  useEffect(() => {
    const trimmed = displayName.trim();
    if (!accessToken || !trimmed || trimmed === lastSavedName.current) return;
    const timeout = setTimeout(async () => {
      setSaving(true);
      await fetch(USER_API, {
        method: HTTP_METHOD.PATCH,
        headers: {
          [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ displayName: trimmed }),
      });
      lastSavedName.current = trimmed;
      // Refreshing swaps the access token, which would re-run this effect; the
      // lastSavedName guard above makes that re-run a no-op.
      await supabase.auth.refreshSession();
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), FEEDBACK_RESET_MS);
    }, DISPLAY_NAME_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [displayName, accessToken]);

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-8">
      <section id={USER_SETTINGS_SECTION.ACCOUNT} className="space-y-3">
        <Text size="3" weight="medium">
          {t('SETTINGS.ACCOUNT.TITLE')}
        </Text>
        <SettingsGroup>
          <SettingsRow
            label={t('SETTINGS.ACCOUNT.DISPLAY_NAME')}
            hint={
              saving
                ? t('SETTINGS.ACCOUNT.SAVING')
                : saved
                  ? t('SETTINGS.ACCOUNT.SAVED')
                  : ''
            }
          >
            <Input
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder={t('SETTINGS.ACCOUNT.DISPLAY_NAME_PLACEHOLDER')}
              className="h-8 w-44 min-w-0 px-2 sm:w-56"
            />
          </SettingsRow>
          <SettingsRow label={t('SETTINGS.ACCOUNT.USER_ID')}>
            {session?.user.id ? (
              <button
                onClick={handleCopyUserId}
                className="flex items-center gap-2 bg-transparent border-none cursor-pointer text-inherit p-0"
                aria-label={t('SETTINGS.ACCOUNT.COPY_USER_ID')}
              >
                <Text size="2" className="font-mono text-xs">
                  {session.user.id}
                </Text>
                {userIdCopied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            ) : (
              <Text size="2">—</Text>
            )}
          </SettingsRow>
          <SettingsRow label={t('SETTINGS.ACCOUNT.EMAIL')}>
            <Text size="2">{session?.user.email ?? '—'}</Text>
          </SettingsRow>
        </SettingsGroup>
      </section>

      <section id={USER_SETTINGS_SECTION.APP_SETTINGS} className="space-y-3">
        <Text size="3" weight="medium">
          {t('SETTINGS.APP_SETTINGS')}
        </Text>
        <SettingsGroup>
          <SettingsRow
            id={USER_SETTINGS_SECTION.LANGUAGE}
            label={t('SETTINGS.LANGUAGE.TITLE')}
          >
            <Select
              value={LANGUAGE_OPTIONS.find(({ id }) => id === locale)}
              onValueChange={({ id }) => setLocale(id)}
              options={LANGUAGE_OPTIONS}
              optionIdentifier="id"
              optionDisplayKey="label"
              aria-label={t('SETTINGS.LANGUAGE.LABEL')}
            />
          </SettingsRow>
          <SettingsRow
            id={USER_SETTINGS_SECTION.APPEARANCE}
            label={t('SETTINGS.APPEARANCE.THEME')}
          >
            <ThemePreferenceControl
              label={t('SETTINGS.APPEARANCE.THEME')}
              labels={{
                system: t('SETTINGS.APPEARANCE.SYSTEM'),
                light: t('SETTINGS.APPEARANCE.LIGHT'),
                dark: t('SETTINGS.APPEARANCE.DARK'),
              }}
            />
          </SettingsRow>
        </SettingsGroup>
      </section>
    </div>
  );
}
