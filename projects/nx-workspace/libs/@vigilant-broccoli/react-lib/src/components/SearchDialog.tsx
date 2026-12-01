import {
  KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { Search } from 'lucide-react';
import { fuzzyMatch } from '../utils/fuzzy-match.utils';
import { cn } from '../utils/cn';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from './Dialog';

const KEYS = {
  DOWN: 'ArrowDown',
  UP: 'ArrowUp',
  ENTER: 'Enter',
} as const;

const DEFAULT_MAX_RESULTS = 8;

const DIALOG_CLASS =
  'top-[10vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 data-[state=closed]:slide-out-to-top-0 data-[state=open]:slide-in-from-top-0 motion-reduce:!animate-none';

export const SEARCH_MATCH_MODE = {
  SUBSEQUENCE: 'subsequence',
  TOKENS: 'tokens',
} as const;
export type SearchMatchMode =
  (typeof SEARCH_MATCH_MODE)[keyof typeof SEARCH_MATCH_MODE];

export type SearchDialogItem = {
  id: string;
  title: string;
  description?: string;
  // Category label shown as a badge; matched in tokens mode ("npm common").
  type?: string;
};

export type SearchDialogProps<T extends SearchDialogItem> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: T[];
  onSelect: (item: T) => void;
  title: string;
  description: string;
  placeholder: string;
  emptyLabel: string;
  maxResults?: number;
  // `tokens` matches each space-separated word on its own, in any order.
  matchMode?: SearchMatchMode;
};

// A query can also name the item's context ("home settings data"), so the
// description is matched joined to the title. The title alone still ranks
// first when it matches, since the description-prefixed path loses the
// start-of-string bonus.
const matchItem = (query: string, { title, description }: SearchDialogItem) => {
  const byTitle = fuzzyMatch(query, title);
  if (!description) return byTitle;
  const byPath = fuzzyMatch(query, `${description} ${title}`);
  if (!byPath.matched) return byTitle;
  return byTitle.matched && byTitle.score >= byPath.score ? byTitle : byPath;
};

// Every word must hit the title or type fuzzily, or the description as a plain
// substring: fuzzy matching a short word inside a long description matches
// almost anything.
const TITLE_WORD_BONUS = 20;
const DESCRIPTION_WORD_SCORE = 5;

const matchWord = (
  word: string,
  { title, description, type }: SearchDialogItem,
) => {
  const byTitle = fuzzyMatch(word, title);
  const byType = type ? fuzzyMatch(word, type) : null;
  if (byTitle.matched || byType?.matched) {
    return Math.max(
      byTitle.matched ? byTitle.score + TITLE_WORD_BONUS : 0,
      byType?.matched ? byType.score : 0,
    );
  }
  return description?.toLowerCase().includes(word.toLowerCase())
    ? DESCRIPTION_WORD_SCORE
    : null;
};

const matchItemTokens = (query: string, item: SearchDialogItem) => {
  let score = 0;
  for (const word of query.split(/\s+/)) {
    const wordScore = matchWord(word, item);
    if (wordScore === null) return { matched: false, score: 0 };
    score += wordScore;
  }
  return { matched: true, score };
};

export const SearchDialog = <T extends SearchDialogItem>({
  open,
  onOpenChange,
  items,
  onSelect,
  title,
  description,
  placeholder,
  emptyLabel,
  maxResults = DEFAULT_MAX_RESULTS,
  matchMode = SEARCH_MATCH_MODE.SUBSEQUENCE,
}: SearchDialogProps<T>) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [list, setList] = useState<HTMLUListElement | null>(null);
  const [listHeight, setListHeight] = useState<number>();

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return items.slice(0, maxResults);
    const match =
      matchMode === SEARCH_MATCH_MODE.TOKENS ? matchItemTokens : matchItem;
    return items
      .map(item => ({ item, ...match(trimmed, item) }))
      .filter(result => result.matched)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults)
      .map(result => result.item);
  }, [items, query, maxResults, matchMode]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
  }, [open]);

  // The portal mounts the list a render after `open` flips, so observe it via
  // a callback ref rather than an effect keyed on `open`. The layout effect
  // measures before paint and the height starts unset (auto, which CSS cannot
  // animate from), so opening never grows the list from zero.
  useLayoutEffect(() => {
    if (!list) {
      setListHeight(undefined);
      return;
    }
    const observer = new ResizeObserver(() => setListHeight(list.offsetHeight));
    observer.observe(list);
    setListHeight(list.offsetHeight);
    return () => observer.disconnect();
  }, [list]);

  const select = (item: T) => {
    onOpenChange(false);
    onSelect(item);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === KEYS.DOWN || e.key === KEYS.UP) {
      e.preventDefault();
      if (!results.length) return;
      const step = e.key === KEYS.DOWN ? 1 : -1;
      setActiveIndex(index => (index + step + results.length) % results.length);
    } else if (e.key === KEYS.ENTER && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const item = results[activeIndex];
      if (item) select(item);
    }
  };

  const activeId = results[activeIndex]
    ? `search-result-${activeIndex}`
    : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={DIALOG_CLASS}
        onKeyDown={handleKeyDown}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <div className="flex items-center gap-3 border-b border-gray-200 px-4 dark:border-gray-700">
          <Search
            className="h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400"
            aria-hidden="true"
          />
          <input
            autoFocus
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={placeholder}
            role="combobox"
            aria-expanded
            aria-controls="search-results"
            aria-activedescendant={activeId}
            className="h-12 w-full bg-transparent text-base outline-none placeholder:text-gray-400"
          />
        </div>
        <div
          style={{ height: listHeight }}
          className="overflow-hidden transition-[height] duration-200 ease-out motion-reduce:transition-none"
        >
          <ul
            ref={setList}
            id="search-results"
            role="listbox"
            className="max-h-[60vh] overflow-y-auto p-2"
          >
            {results.length === 0 && (
              <li className="animate-in fade-in-0 px-3 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                {emptyLabel}
              </li>
            )}
            {results.map((item, index) => (
              <li
                key={item.id}
                id={`search-result-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => select(item)}
                ref={node => {
                  if (index === activeIndex)
                    node?.scrollIntoView({ block: 'nearest' });
                }}
                className={cn(
                  'animate-in fade-in-0 cursor-pointer rounded-md px-3 py-2 duration-200 motion-reduce:animate-none',
                  index === activeIndex && 'bg-gray-100 dark:bg-gray-800',
                )}
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span className="min-w-0 truncate">{item.title}</span>
                  {item.type && (
                    <span className="shrink-0 rounded border border-gray-200 px-1.5 text-[10px] font-normal uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">
                      {item.type}
                    </span>
                  )}
                </div>
                {item.description && (
                  <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                    {item.description}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
};
