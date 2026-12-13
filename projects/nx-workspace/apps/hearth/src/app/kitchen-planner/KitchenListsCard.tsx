'use client';

import { useEffect, useState } from 'react';
import {
  ListTodo,
  LucideIcon,
  Search,
  ShoppingCart,
  UtensilsCrossed,
} from 'lucide-react';
import {
  Button,
  CardContainer,
  Select,
  SortSelect,
  cn,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';
import {
  GROCERY_SORT_MODE,
  GROCERY_SORT_MODE_OPTIONS,
  GROCERY_STORAGE_KEY_PREFIX,
} from '../grocery/grocery-sections.consts';
import { useGrocerySortMode } from '../grocery/use-grocery-sort-mode';
import { TaskList } from '../components/TaskList';
import { TaskSearchDialog } from '../components/TaskSearchDialog';
import { focusTaskRow } from '@vigilant-broccoli/react-lib-tasks/task-search';
import { TASK_LIST, isTaskList } from '../../lib/task-lists';
import {
  GROCERY_LIST,
  HOME_TASKS_LIST,
  KITCHEN_TASKS_LIST,
} from '../../lib/kitchen-planner-tabs';

const LIST_ICONS: Record<string, LucideIcon> = {
  [HOME_TASKS_LIST]: ListTodo,
  [KITCHEN_TASKS_LIST]: UtensilsCrossed,
  [GROCERY_LIST]: ShoppingCart,
};

/** Remembers the selected list in localStorage under `storageKey`. */
export const useStoredKitchenList = (
  storageKey: string,
  lists: string[],
  defaultList = lists[0],
) => {
  const [activeList, setActiveList] = useState(defaultList);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored && lists.includes(stored)) setActiveList(stored);
  }, [storageKey, lists]);

  const selectList = (id: string) => {
    // Store the matching constant, not the option's field, so only a known
    // list id ever reaches localStorage.
    const list = lists.find(known => known === id);
    if (!list) return;
    setActiveList(list);
    localStorage.setItem(storageKey, list);
  };

  return [activeList, selectList] as const;
};

/** List and sort state shared by the selector and the card, which may sit apart. */
export const useKitchenLists = (
  storageKey: string,
  lists: string[],
  defaultList?: string,
) => {
  const [activeList, selectList] = useStoredKitchenList(
    storageKey,
    lists,
    defaultList,
  );
  const [sortMode, setSortMode] = useGrocerySortMode(
    GROCERY_STORAGE_KEY_PREFIX,
  );
  return { lists, activeList, selectList, sortMode, setSortMode };
};

export type KitchenListsState = ReturnType<typeof useKitchenLists>;

/** Switches between the lists. */
export function KitchenListSelector({
  state: { lists, activeList, selectList },
  className,
}: {
  state: KitchenListsState;
  className?: string;
}) {
  const { t } = useTranslation();
  const listOptions = lists.map(id => ({
    id,
    label: t(TAB_LABEL_KEYS[id]),
  }));

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Select
        value={listOptions.find(list => list.id === activeList)}
        onValueChange={({ id }) => selectList(id)}
        options={listOptions}
        optionIdentifier="id"
        optionDisplayKey="label"
        renderItem={({ id, label }) => {
          const Icon = LIST_ICONS[id];
          return (
            <span className="flex items-center gap-2">
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{label}</span>
            </span>
          );
        }}
        aria-label={t('KITCHEN_PLANNER.LIST_LABEL')}
        triggerClassName="w-full"
      />
    </div>
  );
}

type Props = {
  state: KitchenListsState;
  refreshSignal?: number;
  onCalendarEventAdded?: () => void;
  fill?: boolean;
};

/** One card showing the selected list, with the selector above its progress bar. */
export function KitchenListsCard({
  state,
  refreshSignal,
  onCalendarEventAdded,
  fill,
}: Props) {
  const { t } = useTranslation();
  const { activeList, sortMode, setSortMode, selectList } = state;
  const [searchOpen, setSearchOpen] = useState(false);
  const sortLabels = {
    [GROCERY_SORT_MODE.DEFAULT]: t('GROCERY.SORT.DEFAULT'),
    [GROCERY_SORT_MODE.STORE_SECTION]: t('GROCERY.SORT.STORE_SECTION'),
  };

  const header = (
    <div className="flex items-center gap-2">
      <KitchenListSelector state={state} className="min-w-0 flex-1" />
      {activeList === GROCERY_LIST && (
        <SortSelect
          value={sortMode}
          onValueChange={setSortMode}
          options={GROCERY_SORT_MODE_OPTIONS}
          labels={sortLabels}
          label={t('GROCERY.SORT.LABEL')}
          iconLabel
        />
      )}
      <Button
        variant="outline"
        size="icon"
        className="h-10 w-10 shrink-0"
        aria-label={t('KITCHEN_PLANNER.SEARCH_TASKS')}
        onClick={() => setSearchOpen(true)}
      >
        <Search size={16} />
      </Button>
    </div>
  );

  return (
    <CardContainer fill={fill} plainOnMobile>
      {activeList === HOME_TASKS_LIST && (
        <TaskList
          list={TASK_LIST.HOME_TASKS}
          refreshSignal={refreshSignal}
          onCalendarEventAdded={onCalendarEventAdded}
          headerPrefix={header}
        />
      )}
      {activeList === KITCHEN_TASKS_LIST && (
        <TaskList
          list={TASK_LIST.KITCHEN_TASKS}
          refreshSignal={refreshSignal}
          onCalendarEventAdded={onCalendarEventAdded}
          headerPrefix={header}
        />
      )}
      {activeList === GROCERY_LIST && (
        <TaskList
          list={TASK_LIST.GROCERY}
          sectionSortMode={sortMode}
          refreshSignal={refreshSignal}
          onCalendarEventAdded={onCalendarEventAdded}
          headerPrefix={header}
        />
      )}
      <TaskSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        lists={state.lists.filter(isTaskList)}
        onSelect={({ list, taskId }) => {
          selectList(list);
          if (taskId) focusTaskRow(taskId);
        }}
      />
    </CardContainer>
  );
}
