'use client';

import { LucideIcon } from 'lucide-react';
import { IconTabList } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';

export type MobileTab = { value: string; Icon: LucideIcon };

/** Translates tab labels for the shared icon tabs that reveal the selected label. */
export function MobileTabList({ tabs }: { tabs: MobileTab[] }) {
  const { t } = useTranslation();
  return (
    <IconTabList
      tabs={tabs.map(({ value, Icon }) => ({
        value,
        Icon,
        label: t(TAB_LABEL_KEYS[value]),
      }))}
    />
  );
}
