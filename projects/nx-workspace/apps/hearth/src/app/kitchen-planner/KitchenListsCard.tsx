'use client';

import { useEffect, useState } from 'react';
import { BrushCleaning, Hammer, LucideIcon, ShoppingCart } from 'lucide-react';
import {
  CardContainer,
  Select,
  SortSelect,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';
import {
  GROCERY_STORAGE_KEY_PREFIX,
  GroceryList,
} from '../grocery/GroceryList';
import {
  GROCERY_SORT_MODE,
  GROCERY_SORT_MODE_OPTIONS,
} from '../grocery/grocery-sections.consts';
import { useGrocerySortMode } from '../grocery/use-grocery-sort-mode';
import { KitchenChoresList } from '../kitchen-chores/KitchenChoresList';
import { KitchenProjectsList } from '../kitchen-projects/KitchenProjectsList';
import {
  CHORES_LIST,
  GROCERY_LIST,
  PROJECTS_LIST,
} from '../../lib/kitchen-planner-tabs';

const LIST_ICONS: Record<string, LucideIcon> = {
  [GROCERY_LIST]: ShoppingCart,
  [CHORES_LIST]: BrushCleaning,
  [PROJECTS_LIST]: Hammer,
};

/** Remembers the selected list in localStorage under `storageKey`. */
export const useStoredKitchenList = (storageKey: string, lists: string[]) => {
  const [activeList, setActiveList] = useState(lists[0]);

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

type Props = {
  lists: string[];
  activeList: string;
  onListChange: (id: string) => void;
  refreshSignal?: number;
  onCalendarEventAdded?: () => void;
  fill?: boolean;
};

/** One card whose selector switches between the kitchen lists. */
export function KitchenListsCard({
  lists,
  activeList,
  onListChange,
  refreshSignal,
  onCalendarEventAdded,
  fill,
}: Props) {
  const { t } = useTranslation();
  const [sortMode, setSortMode] = useGrocerySortMode(
    GROCERY_STORAGE_KEY_PREFIX,
  );
  const listOptions = lists.map(id => ({
    id,
    label: t(TAB_LABEL_KEYS[id]),
  }));
  const sortLabels = {
    [GROCERY_SORT_MODE.DEFAULT]: t('GROCERY.SORT.DEFAULT'),
    [GROCERY_SORT_MODE.STORE_SECTION]: t('GROCERY.SORT.STORE_SECTION'),
  };

  return (
    <CardContainer fill={fill}>
      <div className="flex items-center gap-2">
        <Select
          value={listOptions.find(list => list.id === activeList)}
          onValueChange={({ id }) => onListChange(id)}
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
        {activeList === GROCERY_LIST && (
          <div className="ml-auto">
            <SortSelect
              value={sortMode}
              onValueChange={setSortMode}
              options={GROCERY_SORT_MODE_OPTIONS}
              labels={sortLabels}
            />
          </div>
        )}
      </div>
      {activeList === GROCERY_LIST && (
        <GroceryList
          sortMode={sortMode}
          refreshSignal={refreshSignal}
          onCalendarEventAdded={onCalendarEventAdded}
          fill={fill}
        />
      )}
      {activeList === CHORES_LIST && (
        <KitchenChoresList
          onCalendarEventAdded={onCalendarEventAdded}
          fill={fill}
        />
      )}
      {activeList === PROJECTS_LIST && <KitchenProjectsList />}
    </CardContainer>
  );
}
