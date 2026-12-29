'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LayoutList, Rows3, Star, type LucideIcon } from 'lucide-react';
import {
  type ButtonConfig,
  ButtonList,
  CopyButton,
  type Direction,
  EllipsisCTA,
  type EllipsisAction,
  fuzzyMatch,
  IconButton,
  moveQuickLinkFocusByDirection,
  QUICK_LINK_ITEM_ATTR,
  SEARCH_INPUT_SIZE,
  SearchInput,
  Text,
  Tabs,
  TabsList,
  TabsTrigger,
  WINDOW_OPEN_FEATURES,
  Button,
} from '@vigilant-broccoli/react-lib';

export const ENTRY_DIRECTORY_VIEW = {
  ROWS: 'rows',
  GROUPED: 'grouped',
} as const;

export type EntryDirectoryView =
  (typeof ENTRY_DIRECTORY_VIEW)[keyof typeof ENTRY_DIRECTORY_VIEW];

export type EntryDirectoryItem = {
  label: string;
  value: string;
  onOpen?: () => void;
  isExternal?: boolean;
  isFavorite?: boolean;
  onFavoriteToggle?: () => void;
  /** Replaces the default row buttons (favorite, open, copy) in the rows view. */
  actions?: ReactNode;
  /** Rows view: shows an ellipsis menu with these actions in place of the open button, since clicking the row already opens it. */
  menuActions?: EllipsisAction[];
};

export type EntryDirectoryGroup = {
  /** An empty name renders the entries without a heading. */
  name: string;
  isFavorites?: boolean;
  entries: EntryDirectoryItem[];
};

const SEARCH_PLACEHOLDER = 'Search...';
const EMPTY_MESSAGE = 'No entries found.';
const VIEW_TOGGLE_LABEL = 'View';
const WINDOW_TARGET_BLANK = '_blank';
const URL_PREFIX = 'http';
const ENTER_KEY = 'Enter';

const VIEW_OPTIONS: {
  value: EntryDirectoryView;
  label: string;
  description: string;
  Icon: LucideIcon;
}[] = [
  {
    value: ENTRY_DIRECTORY_VIEW.GROUPED,
    label: 'Grouped',
    description: 'Grouped: badges under group titles',
    Icon: LayoutList,
  },
  {
    value: ENTRY_DIRECTORY_VIEW.ROWS,
    label: 'Rows',
    description: 'Rows: detailed rows with open and copy buttons',
    Icon: Rows3,
  },
];

const VIEW_ICON_SIZE = 16;
const FAVORITE_BADGE_PREFIX = '★ ';
const ADD_FAVORITE_LABEL = (label: string) => `Add ${label} to favorites`;
const REMOVE_FAVORITE_LABEL = (label: string) =>
  `Remove ${label} from favorites`;

const ARROW_DIRECTION: Record<string, Direction> = {
  ArrowDown: 'down',
  ArrowUp: 'up',
  ArrowRight: 'right',
  ArrowLeft: 'left',
};

const isUrl = (value: string) => value.startsWith(URL_PREFIX);

const isEntryDirectoryView = (
  value: string | null,
): value is EntryDirectoryView =>
  VIEW_OPTIONS.some(option => option.value === value);

const openUrl = (url: string) =>
  window.open(url, WINDOW_TARGET_BLANK, WINDOW_OPEN_FEATURES);

type ScoredEntry = { entry: EntryDirectoryItem; score: number };

const scoreEntry = (entry: EntryDirectoryItem, query: string) => {
  const labelMatch = fuzzyMatch(query, entry.label);
  if (labelMatch.matched) return labelMatch.score;
  return entry.value.toLowerCase().includes(query.toLowerCase()) ? 0 : null;
};

const searchGroups = (groups: EntryDirectoryGroup[], query: string) => {
  if (!query) {
    return groups.map(group => ({
      name: group.name,
      isFavorites: group.isFavorites,
      scored: group.entries.map<ScoredEntry>(entry => ({ entry, score: 0 })),
    }));
  }
  return groups
    .map(group => ({
      name: group.name,
      isFavorites: group.isFavorites,
      scored: group.entries
        .flatMap<ScoredEntry>(entry => {
          const score = scoreEntry(entry, query);
          return score === null ? [] : [{ entry, score }];
        })
        .sort((a, b) => b.score - a.score),
    }))
    .filter(group => group.scored.length > 0)
    .sort((a, b) => b.scored[0].score - a.scored[0].score);
};

export const EntryDirectoryRow = ({
  entry,
  onActivate,
  onKeyDown,
  actions,
}: {
  entry: EntryDirectoryItem;
  onActivate: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  /** Replaces the default favorite, open and copy buttons. */
  actions?: ReactNode;
}) => (
  <li className="flex min-h-11 items-center bg-card text-card-foreground has-[[data-quick-link-item=true]:focus-visible]:ring-2 has-[[data-quick-link-item=true]:focus-visible]:ring-inset has-[[data-quick-link-item=true]:focus-visible]:ring-ring [&_button]:min-h-11 [&_button]:shrink-0 [&_button]:focus-visible:outline-none [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-inset [&_button]:focus-visible:ring-ring [&_button]:active:bg-muted">
    <button
      type="button"
      {...{ [QUICK_LINK_ITEM_ATTR]: 'true' }}
      onClick={onActivate}
      onKeyDown={onKeyDown}
      className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1.5 text-left outline-none transition-colors hover:bg-accent active:bg-muted"
    >
      <span className="w-full truncate text-sm font-medium" title={entry.label}>
        {entry.label}
      </span>
      <span
        className="w-full truncate font-mono text-xs text-muted-foreground"
        title={entry.value}
      >
        {entry.value}
      </span>
    </button>
    <div className="flex shrink-0 items-center pr-1 [&_button]:min-w-11">
      {actions ?? entry.actions ?? (
        <>
          {entry.onFavoriteToggle && <FavoriteButton entry={entry} />}
          {!entry.menuActions && (entry.onOpen || isUrl(entry.value)) && (
            <IconButton
              variant="ghost"
              icon="external-link"
              onClick={onActivate}
            />
          )}
          <CopyButton text={entry.value} />
          {entry.menuActions && <EllipsisCTA actions={entry.menuActions} />}
        </>
      )}
    </div>
  </li>
);

const FavoriteButton = ({ entry }: { entry: EntryDirectoryItem }) => {
  const accessibleLabel = entry.isFavorite
    ? REMOVE_FAVORITE_LABEL(entry.label)
    : ADD_FAVORITE_LABEL(entry.label);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={accessibleLabel}
      aria-pressed={entry.isFavorite ?? false}
      title={accessibleLabel}
      onClick={event => {
        event.preventDefault();
        event.stopPropagation();
        entry.onFavoriteToggle?.();
      }}
      className="min-h-11 min-w-11 shrink-0"
    >
      <Star
        size={16}
        aria-hidden="true"
        fill={entry.isFavorite ? 'currentColor' : 'none'}
      />
    </Button>
  );
};

export const EntryDirectory = ({
  groups,
  searchPlaceholder = SEARCH_PLACEHOLDER,
  defaultView = ENTRY_DIRECTORY_VIEW.ROWS,
  storageKey,
  onEntryOpen,
  onEntryCopy,
  autoFocusSearch = false,
  emptyState,
}: {
  groups: EntryDirectoryGroup[];
  searchPlaceholder?: string;
  defaultView?: EntryDirectoryView;
  /** Persists the chosen view in localStorage under this key. */
  storageKey?: string;
  onEntryOpen?: () => void;
  /** Called with the value after activating an entry that has no open action and is not a URL copied it. */
  onEntryCopy?: (value: string) => void;
  autoFocusSearch?: boolean;
  /** Replaces "No entries found." when `groups` holds no entries at all; a search with no matches keeps the default message. */
  emptyState?: ReactNode;
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<EntryDirectoryView>(defaultView);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const savedView = localStorage.getItem(storageKey);
      if (isEntryDirectoryView(savedView)) setView(savedView);
    } catch {
      // Keep the default view when browser storage is unavailable.
    }
  }, [storageKey]);

  useEffect(() => {
    if (autoFocusSearch) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [autoFocusSearch]);

  const handleViewChange = (nextView: EntryDirectoryView) => {
    setView(nextView);
    try {
      if (storageKey) localStorage.setItem(storageKey, nextView);
    } catch {
      // View changes still work without persistence.
    }
  };

  const query = searchQuery.trim();
  const searched = searchGroups(groups, query).sort((a, b) => {
    if (a.isFavorites !== b.isFavorites) return a.isFavorites ? -1 : 1;
    return query ? b.scored[0].score - a.scored[0].score : 0;
  });
  const entries = searched.flatMap(group => group.scored.map(s => s.entry));
  const bestEntry = searched
    .flatMap(group => group.scored)
    .reduce<ScoredEntry | null>(
      (best, current) => (!best || current.score > best.score ? current : best),
      null,
    )?.entry;

  const activate = (entry: EntryDirectoryItem) => {
    if (entry.onOpen) {
      entry.onOpen();
    } else if (isUrl(entry.value)) {
      openUrl(entry.value);
    } else {
      void navigator.clipboard
        .writeText(entry.value)
        .then(() => onEntryCopy?.(entry.value));
    }
    onEntryOpen?.();
  };

  const moveFocus = (e: React.KeyboardEvent<HTMLElement>) => {
    const direction = ARROW_DIRECTION[e.key];
    if (!direction) return false;
    e.preventDefault();
    moveQuickLinkFocusByDirection({
      contentRoot: contentRef.current,
      searchInput: searchInputRef.current,
      currentElement: e.currentTarget,
      direction,
    });
    return true;
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ENTER_KEY) {
      e.preventDefault();
      if (!bestEntry) return;
      activate(bestEntry);
      setSearchQuery('');
      return;
    }
    moveFocus(e);
  };

  const handleRowKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    moveFocus(e);
  };

  const toButtonConfig = (entry: EntryDirectoryItem): ButtonConfig => ({
    label: entry.isFavorite
      ? `${FAVORITE_BADGE_PREFIX}${entry.label}`
      : entry.label,
    onClick: () => activate(entry),
    isExternal: entry.isExternal ?? (!entry.onOpen && isUrl(entry.value)),
  });

  const renderButtons = (items: EntryDirectoryItem[]) => (
    <div className="flex flex-wrap gap-2">
      {items.map((entry, index) => (
        <ButtonList
          key={`${entry.label}-${index}`}
          buttons={[toButtonConfig(entry)]}
          className="gap-0"
          navigationRootRef={contentRef}
          searchInputRef={searchInputRef}
        />
      ))}
    </div>
  );

  const renderGroup = (group: (typeof searched)[number], index: number) => {
    const items = group.scored.map(({ entry }) => entry);
    const isRows = view === ENTRY_DIRECTORY_VIEW.ROWS;
    return (
      <div
        key={`${group.name}-${index}`}
        className={`flex flex-col ${isRows ? 'gap-1' : 'gap-2'}`}
      >
        {group.name && (
          <Text size="3" weight="medium">
            {group.name}
          </Text>
        )}
        {isRows ? (
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
            {items.map((entry, entryIndex) => (
              <EntryDirectoryRow
                key={`${entry.label}-${entryIndex}`}
                entry={entry}
                onActivate={() => activate(entry)}
                onKeyDown={handleRowKeyDown}
              />
            ))}
          </ul>
        ) : (
          renderButtons(items)
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <SearchInput
            ref={searchInputRef}
            inputSize={SEARCH_INPUT_SIZE.DEFAULT}
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            onClear={() => setSearchQuery('')}
            onKeyDown={handleSearchKeyDown}
          />
        </div>
        <Tabs
          value={view}
          onValueChange={next => handleViewChange(next as EntryDirectoryView)}
        >
          <TabsList aria-label={VIEW_TOGGLE_LABEL} className="h-11">
            {VIEW_OPTIONS.map(({ value, label, description, Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                aria-label={label}
                title={description}
                className="px-2"
              >
                <Icon size={VIEW_ICON_SIZE} />
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {entries.length === 0 ? (
        emptyState && !groups.some(group => group.entries.length) ? (
          emptyState
        ) : (
          <Text size="2" color="gray">
            {EMPTY_MESSAGE}
          </Text>
        )
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div
            ref={contentRef}
            className={`flex flex-col py-3 ${view === ENTRY_DIRECTORY_VIEW.ROWS ? 'gap-3' : 'gap-4'}`}
          >
            {searched.map(renderGroup)}
          </div>
        </div>
      )}
    </div>
  );
};
