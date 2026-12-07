'use client';

import { useEffect, useState } from 'react';
import { SearchDialog, SearchDialogItem } from '@vigilant-broccoli/react-lib';
import { useAuthHeader } from '../hooks/use-auth-headers';
import { useHome } from '../providers/home-provider';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';
import { TaskListKey } from '../../lib/task-lists';
import { LIST_CONFIG, TASKS_API, withList } from './tasks.utils';

/** A task row, or a whole list when `taskId` is absent. */
export type TaskSearchItem = SearchDialogItem & {
  list: TaskListKey;
  taskId?: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lists: TaskListKey[];
  onSelect: (item: TaskSearchItem) => void;
};

// Pending items only: recurring tasks that are not archived and one-off items
// that are not completed. Fetched on every open so results reflect edits made
// since the last search.
export function TaskSearchDialog({
  open,
  onOpenChange,
  lists,
  onSelect,
}: Props) {
  const { t } = useTranslation();
  const { selectedHomeId: homeId } = useHome();
  const authHeader = useAuthHeader();
  const [taskItems, setTaskItems] = useState<TaskSearchItem[]>([]);
  const listsKey = lists.join(',');

  useEffect(() => {
    if (!open || !homeId) return;
    let cancelled = false;
    const load = async () => {
      const headers = await authHeader();
      const fetchJson = async (url: string) => {
        const data = await (await fetch(url, { headers })).json();
        return Array.isArray(data) ? data : [];
      };
      const perList = await Promise.all(
        lists.map(async (list): Promise<TaskSearchItem[]> => {
          const [recurring, oneOff] = await Promise.all([
            fetchJson(withList(TASKS_API.RECURRING, homeId, list)),
            fetchJson(`${LIST_CONFIG[list].oneOffEndpoint}?homeId=${homeId}`),
          ]);
          const description = t(TAB_LABEL_KEYS[list]);
          return [
            ...recurring
              .filter(({ archivedAt }) => !archivedAt)
              .map(({ id, title }) => ({
                id: `${list}:${id}`,
                title,
                description,
                list,
                taskId: id,
              })),
            ...oneOff
              .filter(({ completed }) => !completed)
              .map(({ id, name }) => ({
                id: `${list}:${id}`,
                title: name,
                description,
                list,
                taskId: id,
              })),
          ];
        }),
      );
      if (!cancelled) setTaskItems(perList.flat());
    };
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, homeId, listsKey]);

  // Lists come first so an empty query shows them before any tasks, and they
  // are available while the tasks are still loading.
  const items = [
    ...lists.map((list): TaskSearchItem => ({
      id: list,
      title: t(TAB_LABEL_KEYS[list]),
      type: t('KITCHEN_PLANNER.LIST_LABEL'),
      list,
    })),
    ...taskItems,
  ];

  return (
    <SearchDialog
      open={open}
      onOpenChange={onOpenChange}
      items={items}
      onSelect={onSelect}
      title={t('KITCHEN_PLANNER.SEARCH_TASKS')}
      description={t('KITCHEN_PLANNER.SEARCH_TASKS_DESCRIPTION')}
      placeholder={t('KITCHEN_PLANNER.SEARCH_TASKS_PLACEHOLDER')}
      emptyLabel={t('KITCHEN_PLANNER.SEARCH_TASKS_EMPTY')}
    />
  );
}
