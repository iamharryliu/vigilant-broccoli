'use client';

import { LucideIcon } from 'lucide-react';
import { TabsList, TabsTrigger } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';

export type MobileTab = { value: string; Icon: LucideIcon };

/** Icon-only tabs that reveal the label of the selected one, so many fit a phone. */
export function MobileTabList({ tabs }: { tabs: MobileTab[] }) {
  const { t } = useTranslation();
  return (
    <TabsList className="max-w-full shrink-0 justify-start self-start overflow-x-auto">
      {tabs.map(({ value, Icon }) => {
        const label = t(TAB_LABEL_KEYS[value]);
        return (
          <TabsTrigger
            key={value}
            value={value}
            aria-label={label}
            className="group"
          >
            <Icon size={16} />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-data-[state=active]:ml-2 group-data-[state=active]:max-w-24 group-data-[state=active]:opacity-100">
              {label}
            </span>
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
}
