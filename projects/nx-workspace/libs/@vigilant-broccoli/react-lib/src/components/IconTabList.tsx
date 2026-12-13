'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn';
import { TabsList, TabsTrigger } from './Tabs';

export type IconTab = {
  value: string;
  // Always the accessible name; visible on every tab until they overflow.
  label: string;
  Icon: LucideIcon;
};

/**
 * Tabs that show every label while they fit and, once they would overflow
 * the available width, only the selected tab's. Render it inside `Tabs`.
 *
 * "Available" is the wrapper's own width. By default that is the full row; in
 * a row with siblings (a create button) pass `wrapperClassName="w-auto
 * flex-1"` so the wrapper takes only the leftover space and the labels
 * collapse when the tabs plus the siblings no longer fit.
 */
export const IconTabList = ({
  tabs,
  className,
  wrapperClassName,
}: {
  tabs: IconTab[];
  className?: string;
  wrapperClassName?: string;
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fullWidth = useRef(0);
  const [compact, setCompact] = useState(false);
  const labelsKey = tabs.map(tab => tab.label).join('|');

  // New labels invalidate the measured width; measure again with all shown.
  useLayoutEffect(() => {
    fullWidth.current = 0;
    setCompact(false);
  }, [labelsKey]);

  // Labelled width is only measurable while labels are shown, so remember it
  // to know when a widening container can show them again.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const list = listRef.current;
    if (!wrap || !list) return;
    const update = () => {
      if (!compact) {
        fullWidth.current = list.scrollWidth;
        if (list.scrollWidth > wrap.clientWidth) setCompact(true);
      } else if (wrap.clientWidth >= fullWidth.current) {
        setCompact(false);
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [compact, labelsKey]);

  return (
    <div
      ref={wrapRef}
      className={cn('w-full min-w-0 shrink-0', wrapperClassName)}
    >
      <TabsList
        ref={listRef}
        className={cn('max-w-full justify-start overflow-x-auto', className)}
      >
        {tabs.map(({ value, label, Icon }) => (
          <TabsTrigger
            key={value}
            value={value}
            aria-label={label}
            className="group"
          >
            <Icon size={16} />
            <span
              className={cn(
                'ml-2 whitespace-nowrap',
                compact &&
                  'ml-0 max-w-0 overflow-hidden opacity-0 transition-all duration-300 ease-out group-data-[state=active]:ml-2 group-data-[state=active]:max-w-40 group-data-[state=active]:opacity-100',
              )}
            >
              {label}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  );
};
