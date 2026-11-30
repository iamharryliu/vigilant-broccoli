'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  Badge,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@vigilant-broccoli/react-lib';
import { LayoutList, Rows3, X, type LucideIcon } from 'lucide-react';

// One preference for every list in the language view, remembered per browser.
const VIEW_STORAGE_KEY = 'language-learning-list-view';
const VIEW = {
  BADGES: 'badges',
  ROWS: 'rows',
} as const;
type View = (typeof VIEW)[keyof typeof VIEW];

const VIEW_OPTIONS: { value: View; label: string; Icon: LucideIcon }[] = [
  { value: VIEW.BADGES, label: 'Badges', Icon: LayoutList },
  { value: VIEW.ROWS, label: 'Rows', Icon: Rows3 },
];

const isView = (value: string | null): value is View =>
  VIEW_OPTIONS.some(option => option.value === value);

export const useListView = () => {
  const [view, setView] = useState<View>(VIEW.BADGES);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (isView(saved)) setView(saved);
    } catch {
      // Keep the default view when browser storage is unavailable.
    }
  }, []);

  const changeView = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // The view still switches without persistence.
    }
  };

  return { view, changeView };
};

type ListViewToggleProps = {
  view: View;
  onChange: (view: View) => void;
};

export const ListViewToggle = ({ view, onChange }: ListViewToggleProps) => (
  <Tabs value={view} onValueChange={next => onChange(next as View)}>
    <TabsList aria-label="View" className="h-11">
      {VIEW_OPTIONS.map(({ value, label, Icon }) => (
        <TabsTrigger
          key={value}
          value={value}
          aria-label={label}
          title={label}
          className="px-2"
        >
          <Icon size={16} />
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);

export type EntryListItem = {
  key: string;
  label: string;
  // Decorative leading content such as a flag.
  prefix?: ReactNode;
};

type EntryListProps = {
  items: EntryListItem[];
  view: View;
  onRemove: (key: string) => void;
  // Makes the label a button, such as to learn a seen word again.
  onSelect?: (key: string) => void;
  className?: string;
};

export const EntryList = ({
  items,
  view,
  onRemove,
  onSelect,
  className,
}: EntryListProps) => {
  const renderLabel = ({ key, label, prefix }: EntryListItem) => {
    const content = (
      <>
        {prefix && <span aria-hidden="true">{prefix}</span>}
        {label}
      </>
    );
    return onSelect ? (
      <button
        type="button"
        onClick={() => onSelect(key)}
        className="flex min-w-0 items-center gap-1 text-left hover:underline"
      >
        {content}
      </button>
    ) : (
      <span className="flex min-w-0 items-center gap-1">{content}</span>
    );
  };

  const removeButton = ({ key, label }: EntryListItem, size: number) => (
    <button
      type="button"
      onClick={() => onRemove(key)}
      aria-label={`Remove ${label}`}
      className="rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
    >
      <X size={size} />
    </button>
  );

  return view === VIEW.BADGES ? (
    <ul className={`flex flex-wrap items-center gap-2 ${className ?? ''}`}>
      {items.map(item => (
        <li key={item.key}>
          <Badge size="2" color="gray" variant="soft">
            {renderLabel(item)}
            <span className="-mr-1">{removeButton(item, 12)}</span>
          </Badge>
        </li>
      ))}
    </ul>
  ) : (
    <ul
      className={`flex flex-col divide-y divide-gray-200 dark:divide-gray-700 ${className ?? ''}`}
    >
      {items.map(item => (
        <li key={item.key} className="flex items-center gap-2 py-2">
          <span className="min-w-0 flex-1 text-gray-900 dark:text-gray-100">
            {renderLabel(item)}
          </span>
          {removeButton(item, 16)}
        </li>
      ))}
    </ul>
  );
};
