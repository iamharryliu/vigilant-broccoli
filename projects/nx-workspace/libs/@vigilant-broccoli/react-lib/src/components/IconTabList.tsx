'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn';
import { TabsList, TabsTrigger } from './Tabs';

export type IconTab = {
  value: string;
  // Visible only on the selected tab; always the accessible name.
  label: string;
  Icon: LucideIcon;
};

/**
 * Icon-only tabs that reveal the label of the selected one, so many fit a
 * phone. Render it inside `Tabs`.
 */
export const IconTabList = ({
  tabs,
  className,
}: {
  tabs: IconTab[];
  className?: string;
}) => (
  <TabsList
    className={cn(
      'max-w-full shrink-0 justify-start self-start overflow-x-auto',
      className,
    )}
  >
    {tabs.map(({ value, label, Icon }) => (
      <TabsTrigger
        key={value}
        value={value}
        aria-label={label}
        className="group"
      >
        <Icon size={16} />
        <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-data-[state=active]:ml-2 group-data-[state=active]:max-w-40 group-data-[state=active]:opacity-100">
          {label}
        </span>
      </TabsTrigger>
    ))}
  </TabsList>
);
