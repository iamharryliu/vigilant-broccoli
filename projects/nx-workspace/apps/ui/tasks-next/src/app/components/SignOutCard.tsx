'use client';

import { ActionCard, SignOutLabel } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';

export function SignOutCard({ onSignOut }: { onSignOut: () => void }) {
  const { t } = useTranslation();
  return (
    <ActionCard
      title={t('SETTINGS.ACCOUNT.SIGN_OUT_TITLE')}
      description={t('SETTINGS.ACCOUNT.SIGN_OUT_DESCRIPTION')}
      actionLabel={<SignOutLabel label={t('AUTH.SIGN_OUT')} />}
      onAction={onSignOut}
    />
  );
}
