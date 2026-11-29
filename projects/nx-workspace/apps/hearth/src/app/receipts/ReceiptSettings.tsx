'use client';

import { useState } from 'react';
import { Text } from '@vigilant-broccoli/react-lib';
import {
  CONTENT_TYPE_HEADER,
  HTTP_METHOD,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import { supabase } from '../../../libs/supabase';
import { useAuth } from '../providers/auth-provider';
import {
  DEFAULT_RENAME_LANGUAGE,
  RENAME_ENABLED_KEY,
  RENAME_LANGUAGE_KEY,
  RENAME_LANGUAGES,
} from '../../lib/types';

const USER_API = '/api/user';

export const ReceiptSettings = () => {
  const session = useAuth();
  const metadata = session?.user.user_metadata ?? {};
  const [renameEnabled, setRenameEnabled] = useState(
    (metadata[RENAME_ENABLED_KEY] as boolean) ?? false,
  );
  const [renameLanguage, setRenameLanguage] = useState(
    (metadata[RENAME_LANGUAGE_KEY] as string) ?? DEFAULT_RENAME_LANGUAGE,
  );

  const patchUser = async (body: Record<string, unknown>) => {
    if (!session?.access_token) return;
    await fetch(USER_API, {
      method: HTTP_METHOD.PATCH,
      headers: {
        [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    });
    await supabase.auth.refreshSession();
  };

  return (
    <div className="border border-border rounded-lg divide-y divide-border">
      <div className="flex items-center justify-between px-4 py-3 gap-4">
        <div>
          <Text size="2" as="p">
            Suggest item renames
          </Text>
          <Text size="1" color="gray">
            Scanned items are renamed to their everyday name. The printed name
            is kept and can be restored per item.
          </Text>
        </div>
        <input
          type="checkbox"
          checked={renameEnabled}
          onChange={e => {
            setRenameEnabled(e.target.checked);
            patchUser({ renameEnabled: e.target.checked });
          }}
          className="shrink-0 cursor-pointer"
        />
      </div>
      <div className="flex items-center justify-between px-4 py-3 gap-4">
        <Text size="2" color="gray" className="shrink-0">
          Rename to
        </Text>
        <select
          value={renameLanguage}
          onChange={e => {
            setRenameLanguage(e.target.value);
            patchUser({ renameLanguage: e.target.value });
          }}
          disabled={!renameEnabled}
          className="h-9 px-2 rounded border border-gray-200 dark:border-gray-700 bg-transparent text-sm disabled:opacity-50"
        >
          {RENAME_LANGUAGES.map(language => (
            <option key={language} value={language}>
              {language}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
