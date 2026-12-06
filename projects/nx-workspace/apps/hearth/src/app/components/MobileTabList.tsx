'use client';

import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { IconTabList } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';

export type MobileTab = { value: string; Icon: LucideIcon };

/**
 * Translates tab labels for the shared icon tabs that reveal the selected
 * label. `trailing` sits to the right of the tabs, which collapse to fit it.
 */
export function MobileTabList({
  tabs,
  trailing,
}: {
  tabs: MobileTab[];
  trailing?: ReactNode;
}) {
  const { t } = useTranslation();
  const tabList = (
    <IconTabList
      wrapperClassName={trailing ? 'w-auto flex-1' : undefined}
      tabs={tabs.map(({ value, Icon }) => ({
        value,
        Icon,
        label: t(TAB_LABEL_KEYS[value]),
      }))}
    />
  );
  if (!trailing) return tabList;
  return (
    <div className="flex items-center gap-2">
      {tabList}
      {trailing}
    </div>
  );
}
