'use client';

import { FormEvent, useId, useState } from 'react';
import { Pencil, Plus, Star } from 'lucide-react';
import {
  AnimatedHeight,
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  EllipsisCTA,
  Input,
  Select,
  SearchInput,
} from '@vigilant-broccoli/react-lib';

export interface ManagedTaskList {
  id: string;
  title: string;
}

export interface TaskListsManagerLabels {
  defaultBadge: string;
  countTitle: string;
  setDefault: string;
  newPlaceholder: string;
  create: string;
  createCta: string;
  createTitle: string;
  cancel: string;
  rename: string;
  delete: string;
  defaultUndeletable: string;
  deleteTitle: string;
  deleteDescription: (title: string) => string;
  failed: string;
  loading: string;
  loadFailed: string;
  empty: string;
  sortBy: string;
  searchPlaceholder: string;
  noMatches: string;
  sortDefault: string;
  sortNameAscending: string;
  sortNameDescending: string;
  sortCountDescending: string;
  sortCountAscending: string;
  onBoard: string;
}

const DEFAULT_LABELS: TaskListsManagerLabels = {
  defaultBadge: 'Default',
  countTitle: 'Active tasks',
  setDefault: 'Set as default list',
  newPlaceholder: 'New list name',
  create: 'Add list',
  createCta: 'Create New Task List',
  createTitle: 'Create task list',
  cancel: 'Cancel',
  rename: 'Rename list',
  delete: 'Delete list',
  defaultUndeletable: "The default list can't be deleted",
  deleteTitle: 'Delete task list',
  deleteDescription: title =>
    `Delete "${title}" and all of its tasks? This can't be undone.`,
  failed: "Couldn't update your task lists. Try again.",
  loading: 'Loading task lists...',
  loadFailed: "Couldn't load your task lists.",
  empty: 'No task lists found',
  sortBy: 'Sort by',
  searchPlaceholder: 'Search task lists...',
  noMatches: 'No task lists match your search',
  sortDefault: 'Default order',
  sortNameAscending: 'Name (A–Z)',
  sortNameDescending: 'Name (Z–A)',
  sortCountDescending: 'Most active tasks',
  sortCountAscending: 'Fewest active tasks',
  onBoard: 'On this board',
};

const SORT = {
  DEFAULT: 'default',
  NAME_ASCENDING: 'name-ascending',
  NAME_DESCENDING: 'name-descending',
  COUNT_DESCENDING: 'count-descending',
  COUNT_ASCENDING: 'count-ascending',
} as const;
type Sort = (typeof SORT)[keyof typeof SORT];

const SORT_COMPARATORS: Record<
  Exclude<Sort, typeof SORT.DEFAULT>,
  (
    a: ManagedTaskList,
    b: ManagedTaskList,
    counts: Record<string, number>,
  ) => number
> = {
  [SORT.NAME_ASCENDING]: (a, b) => a.title.localeCompare(b.title),
  [SORT.NAME_DESCENDING]: (a, b) => b.title.localeCompare(a.title),
  [SORT.COUNT_DESCENDING]: (a, b, counts) =>
    (counts[b.id] ?? 0) - (counts[a.id] ?? 0),
  [SORT.COUNT_ASCENDING]: (a, b, counts) =>
    (counts[a.id] ?? 0) - (counts[b.id] ?? 0),
};

const KEY = { ENTER: 'Enter', ESCAPE: 'Escape' } as const;
const ACTION_ICON_SIZE = 16;

const sortLists = (
  lists: ManagedTaskList[],
  sort: Sort,
  counts: Record<string, number>,
) =>
  sort === SORT.DEFAULT
    ? lists
    : [...lists].sort((a, b) => SORT_COMPARATORS[sort](a, b, counts));

function TaskListRow({
  taskList,
  activeTaskCount,
  isDefault,
  isDeletable,
  onBoard,
  labels,
  onRename,
  onSetDefault,
  onDelete,
  onToggleLane,
  onError,
}: {
  taskList: ManagedTaskList;
  activeTaskCount: number | undefined;
  isDefault: boolean;
  isDeletable: boolean;
  onBoard: boolean | undefined;
  labels: TaskListsManagerLabels;
  onRename: (title: string) => Promise<void>;
  onSetDefault?: () => void;
  onDelete: () => Promise<void>;
  onToggleLane?: (on: boolean) => void;
  onError: () => void;
}) {
  const [draftTitle, setDraftTitle] = useState<string | null>(null);

  const saveRename = async () => {
    const title = draftTitle?.trim();
    setDraftTitle(null);
    if (!title || title === taskList.title) return;
    await onRename(title).catch(onError);
  };

  return (
    <li className="flex items-center gap-2 rounded px-2 py-1 hover:bg-muted">
      {onToggleLane && (
        <Checkbox
          aria-label={`${labels.onBoard}: ${taskList.title}`}
          title={labels.onBoard}
          checked={onBoard === true}
          onCheckedChange={checked => onToggleLane(checked === true)}
        />
      )}
      {draftTitle === null ? (
        <>
          <span
            className="min-w-0 truncate"
            onDoubleClick={() => setDraftTitle(taskList.title)}
          >
            {taskList.title}
          </span>
          {isDefault && <Badge color="blue">{labels.defaultBadge}</Badge>}
          <span className="flex-1" />
          {activeTaskCount !== undefined && (
            <Badge color="gray" title={labels.countTitle}>
              {activeTaskCount}
            </Badge>
          )}
        </>
      ) : (
        <Input
          autoFocus
          aria-label={labels.rename}
          value={draftTitle}
          onChange={event => setDraftTitle(event.target.value)}
          onBlur={() => void saveRename()}
          onKeyDown={event => {
            if (event.key === KEY.ENTER) event.currentTarget.blur();
            if (event.key === KEY.ESCAPE) setDraftTitle(null);
          }}
        />
      )}
      <EllipsisCTA
        actions={[
          {
            label: labels.rename,
            icon: <Pencil size={ACTION_ICON_SIZE} />,
            onSelect: () => setDraftTitle(taskList.title),
          },
          ...(onSetDefault
            ? [
                {
                  label: labels.setDefault,
                  icon: <Star size={ACTION_ICON_SIZE} />,
                  disabled: isDefault,
                  onSelect: onSetDefault,
                },
              ]
            : []),
          {
            label: isDeletable ? labels.delete : labels.defaultUndeletable,
            color: 'red',
            disabled: !isDeletable,
            onSelect: () => onDelete().catch(onError),
            confirm: {
              title: labels.deleteTitle,
              description: labels.deleteDescription(taskList.title),
              confirmLabel: labels.delete,
            },
          },
        ]}
      />
    </li>
  );
}

// One list manager for every surface that edits task lists. Each capability
// shows only when its handler is passed: `onCreate` adds the form,
// `onSetDefault` the default badge and menu item and `onToggleLane` a per-list checkbox for the active board.
export function TaskListsManager({
  taskLists,
  activeTaskCounts = {},
  loadFailed = false,
  defaultTaskListId = null,
  canDeleteFirstList = true,
  boardTaskListIds,
  labels: labelOverrides,
  onCreate,
  onRename,
  onDelete,
  onSetDefault,
  onToggleLane,
}: {
  // Null while loading.
  taskLists: ManagedTaskList[] | null;
  activeTaskCounts?: Record<string, number>;
  loadFailed?: boolean;
  defaultTaskListId?: string | null;
  // Google keeps its first list, which it can't delete.
  canDeleteFirstList?: boolean;
  boardTaskListIds?: ReadonlySet<string>;
  labels?: Partial<TaskListsManagerLabels>;
  onCreate?: (title: string) => Promise<unknown>;
  onRename: (taskListId: string, title: string) => Promise<void>;
  onDelete: (taskListId: string) => Promise<void>;
  onSetDefault?: (taskListId: string) => void;
  onToggleLane?: (taskListId: string, on: boolean) => void;
}) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const [newTitle, setNewTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createFailed, setCreateFailed] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [sort, setSort] = useState<Sort>(SORT.DEFAULT);
  const [query, setQuery] = useState('');
  const sortSelectId = useId();

  const handleCreateOpenChange = (open: boolean) => {
    setCreateOpen(open);
    setNewTitle('');
    setCreateFailed(false);
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title || !onCreate) return;
    setIsCreating(true);
    setCreateFailed(false);
    try {
      await onCreate(title);
      handleCreateOpenChange(false);
    } catch {
      setCreateFailed(true);
    } finally {
      setIsCreating(false);
    }
  };

  // A stored default whose list was deleted falls back to the first list.
  const effectiveDefaultId = taskLists?.some(
    list => list.id === defaultTaskListId,
  )
    ? defaultTaskListId
    : taskLists?.[0]?.id;

  const isDeletableAt = (index: number) =>
    canDeleteFirstList ? (taskLists?.length ?? 0) > 1 : index !== 0;

  const sortLabels: Record<Sort, string> = {
    [SORT.DEFAULT]: labels.sortDefault,
    [SORT.NAME_ASCENDING]: labels.sortNameAscending,
    [SORT.NAME_DESCENDING]: labels.sortNameDescending,
    [SORT.COUNT_DESCENDING]: labels.sortCountDescending,
    [SORT.COUNT_ASCENDING]: labels.sortCountAscending,
  };

  const renderToolbar = () => (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <SearchInput
          className="h-10 text-sm"
          aria-label={labels.searchPlaceholder}
          placeholder={labels.searchPlaceholder}
          value={query}
          onChange={event => setQuery(event.target.value)}
          onClear={() => setQuery('')}
        />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <label htmlFor={sortSelectId} className="text-sm text-muted-foreground">
          {labels.sortBy}
        </label>
        <Select
          id={sortSelectId}
          value={sort}
          options={Object.values(SORT)}
          displayMapper={sortLabels}
          onValueChange={setSort}
        />
      </div>
    </div>
  );

  const normalizedQuery = query.trim().toLowerCase();
  const visibleLists = sortLists(
    taskLists ?? [],
    sort,
    activeTaskCounts,
  ).filter(list => list.title.toLowerCase().includes(normalizedQuery));

  const renderLists = () => {
    if (loadFailed) return <p>{labels.loadFailed}</p>;
    if (!taskLists) return <p>{labels.loading}</p>;
    if (taskLists.length === 0) return <p>{labels.empty}</p>;
    if (visibleLists.length === 0) return <p>{labels.noMatches}</p>;
    return (
      <ul className="flex flex-col gap-1">
        {visibleLists.map(taskList => (
          <TaskListRow
            key={taskList.id}
            taskList={taskList}
            activeTaskCount={activeTaskCounts[taskList.id]}
            isDefault={
              onSetDefault !== undefined && taskList.id === effectiveDefaultId
            }
            isDeletable={isDeletableAt(
              taskLists.findIndex(list => list.id === taskList.id),
            )}
            onBoard={boardTaskListIds?.has(taskList.id)}
            labels={labels}
            onRename={title => onRename(taskList.id, title)}
            onSetDefault={onSetDefault && (() => onSetDefault(taskList.id))}
            onDelete={() => onDelete(taskList.id)}
            onToggleLane={onToggleLane && (on => onToggleLane(taskList.id, on))}
            onError={() => setActionFailed(true)}
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {taskLists && taskLists.length > 0 && renderToolbar()}
      {onCreate && (
        <Dialog open={createOpen} onOpenChange={handleCreateOpenChange}>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              className="h-auto min-h-10 w-full border-2 border-dashed"
            >
              <Plus size={16} />
              {labels.createCta}
            </Button>
          </DialogTrigger>
          <DialogContent
            className="max-w-sm gap-3"
            aria-describedby={undefined}
            showCloseButton={false}
          >
            <DialogTitle className="text-xl font-bold leading-7 tracking-normal">
              {labels.createTitle}
            </DialogTitle>
            <form
              className="flex flex-col gap-3"
              onSubmit={event => void handleCreate(event)}
            >
              <Input
                autoFocus
                aria-label={labels.newPlaceholder}
                placeholder={labels.newPlaceholder}
                value={newTitle}
                onChange={event => setNewTitle(event.target.value)}
              />
              {createFailed && (
                <p className="text-sm text-destructive">{labels.failed}</p>
              )}
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button type="button" variant="secondary">
                    {labels.cancel}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={!newTitle.trim() || isCreating}>
                  {labels.create}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
      <AnimatedHeight>{renderLists()}</AnimatedHeight>
      {actionFailed && <p className="text-destructive">{labels.failed}</p>}
    </div>
  );
}
