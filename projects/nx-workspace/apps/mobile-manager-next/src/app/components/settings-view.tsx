'use client';

import {
  ActionCard,
  SignOutLabel,
  ThemeSettingCard,
} from '@vigilant-broccoli/react-lib';
import { signOut } from '../providers/auth-provider';

const THEME_TITLE = 'Theme';
const SIGN_OUT_TITLE = 'Account';
const SIGN_OUT_DESCRIPTION = 'Sign out of Mobile Manager on this device.';

export const SettingsView = () => (
  <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-4 overflow-y-auto">
    <ThemeSettingCard title={THEME_TITLE} />
    <ActionCard
      title={SIGN_OUT_TITLE}
      description={SIGN_OUT_DESCRIPTION}
      actionLabel={<SignOutLabel />}
      onAction={signOut}
    />
  </div>
);
