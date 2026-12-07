'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useRefetchOnFocus } from '@vigilant-broccoli/react-lib';
import { CheckListItem } from '@vigilant-broccoli/react-lib-checklist';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import {
  ALL_DAYS,
  toDateKey,
} from '@vigilant-broccoli/react-lib-tasks/recurrence';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { useAuthHeader, useJsonAuthHeaders } from './use-auth-headers';
import { assertOk, usePendingWrites } from './use-pending-writes';
import { ChecklistItem } from '../../lib/types';
import { toYmd } from '../../lib/date-utils';
import { TaskListKey } from '../../lib/task-lists';
import { TaskDraft } from '../components/EditTaskDialog';
import {
  GROCERY_SORT_MODE,
  type GrocerySortMode,
} from '../grocery/grocery-sections.consts';
import {
  compareGrocerySections,
  getGrocerySection,
} from '../grocery/grocery-sections';
import {
  LEGACY_TASK_STORAGE_KEYS,
  LIST_CONFIG,
  RecurringTask,
  TASKS_API,
  TaskAssignee,
  TaskCompletion,
  formatInstanceDate,
  getPendingOccurrenceDate,
  withList,
} from '../components/tasks.utils';

const ACCEPTED_STATUS = 'accepted';

const splitArchived = (list: unknown): [RecurringTask[], RecurringTask[]] => {
  const tasks: RecurringTask[] = Array.isArray(list) ? list : [];
  return [
    tasks.filter(({ archivedAt }) => !archivedAt),
    tasks.filter(({ archivedAt }) => archivedAt),
  ];
};

const toPositions = (list: { id: string }[]) =>
  list.map(({ id }, position) => ({ id, position }));

// Pending invites have no user yet, so only accepted members are assignable.
const toAssignees = (members: unknown): TaskAssignee[] =>
  Array.isArray(members)
    ? members
        .filter(
          (member: Record<string, string | null>) =>
            member.status === ACCEPTED_STATUS && member.user_id,
        )
        .map((member: Record<string, string>) => ({
          userId: member.user_id,
          email: member.email,
          displayName: member.display_name ?? null,
        }))
    : [];

type Options = {
  list: TaskListKey;
  /** Grocery only: in store-section mode rows are ordered by section. */
  sectionSortMode?: GrocerySortMode;
  /** Refetches when it changes, e.g. after the assistant adds items. */
  refreshSignal?: number;
  /** Holds off the refetch on window focus, e.g. while a row is being edited. */
  paused?: boolean;
};

/**
 * The data and writes of one task list: its recurring tasks, completions and
 * one-off items, mixed into the checklist rows with optimistic updates. The
 * component keeps only dialog and input state.
 */
export const useTaskList = ({
  list,
  sectionSortMode,
  refreshSignal,
  paused = false,
}: Options) => {
  const { oneOffEndpoint } = LIST_CONFIG[list];
  const isGrouped = sectionSortMode === GROCERY_SORT_MODE.STORE_SECTION;
  const session = useAuth();
  const { selectedHomeId: homeId } = useHome();
  const authHeader = useAuthHeader();
  const jsonHeaders = useJsonAuthHeaders();
  const token = session?.access_token ?? '';

  const [tasks, setTasks] = useState<RecurringTask[]>([]);
  // Removed tasks are kept only to title their completed history.
  const [archivedTasks, setArchivedTasks] = useState<RecurringTask[]>([]);
  const [oneOffTasks, setOneOffTasks] = useState<ChecklistItem[]>([]);
  const [completions, setCompletions] = useState<TaskCompletion[]>([]);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<TaskAssignee[]>([]);
  // Recurring instances change id when completed or reopened; each new id maps
  // to the row it replaces so CheckList plays the completion transition.
  const [transitionFrom, setTransitionFrom] = useState<Record<string, string>>(
    {},
  );
  const { pendingIds, isPending, write } = usePendingWrites();

  const continueRow = (id: string, fromId: string) =>
    setTransitionFrom(prev => ({ ...prev, [id]: fromId }));

  useEffect(() => {
    LEGACY_TASK_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
  }, []);

  const fetchTasks = useCallback(async () => {
    if (!homeId || !token) return;
    const headers = await authHeader();
    const [recurring, oneOff, completions, homeMembers] = await Promise.all(
      [
        withList(TASKS_API.RECURRING, homeId, list),
        `${oneOffEndpoint}?homeId=${homeId}`,
        withList(TASKS_API.COMPLETIONS, homeId, list),
        `/api/homes/${homeId}/members`,
      ].map(async url => (await fetch(url, { headers })).json()),
    );
    const [active, archived] = splitArchived(recurring);
    setTasks(active);
    setArchivedTasks(archived);
    setOneOffTasks(Array.isArray(oneOff) ? oneOff : []);
    setCompletions(Array.isArray(completions) ? completions : []);
    setMembers(toAssignees(homeMembers));
  }, [homeId, token, authHeader, list, oneOffEndpoint]);

  useRefetchOnFocus(fetchTasks, {
    busy: pendingIds.size > 0 || paused,
  });

  // CheckList slides in rows added after it mounts, so it mounts behind the
  // skeleton once the first fetch for a home or list resolves; a refreshSignal
  // refetch keeps it mounted.
  const loadedFetch = useRef<typeof fetchTasks | null>(null);
  useEffect(() => {
    if (loadedFetch.current !== fetchTasks) {
      loadedFetch.current = fetchTasks;
      setTasks([]);
      setArchivedTasks([]);
      setOneOffTasks([]);
      setCompletions([]);
      setMembers([]);
      setLoading(true);
    }
    fetchTasks().finally(() => setLoading(false));
  }, [fetchTasks, refreshSignal]);

  const send = async (url: string, method: string, body: unknown) =>
    fetch(url, {
      method,
      headers: await jsonHeaders(),
      body: JSON.stringify(body),
    });

  const isOneOff = (id: string) => oneOffTasks.some(task => task.id === id);
  const isTask = (id: string) => tasks.some(task => task.id === id);

  const today = new Date();
  const todayYmd = toYmd(today);

  // Each recurring task has at most one pending instance (keyed by task id) and
  // one completed instance per completion (keyed by completion id).
  const pendingItems = tasks.flatMap(task => {
    const occurrenceDate = getPendingOccurrenceDate(task, completions, today);
    if (!occurrenceDate) return [];
    const missed =
      occurrenceDate === todayYmd
        ? ''
        : ` (missed ${formatInstanceDate(occurrenceDate)})`;
    return [{ id: task.id, title: `${task.title}${missed}`, checked: false }];
  });
  const completedItems = completions.flatMap(({ id, taskId, completedAt }) => {
    const task = [...tasks, ...archivedTasks].find(
      ({ id: candidate }) => candidate === taskId,
    );
    return task ? [{ id, title: task.title, checked: true, completedAt }] : [];
  });
  const baseItems: CheckListItem[] = [
    ...pendingItems,
    ...completedItems,
    ...oneOffTasks.map(task => ({
      id: task.id,
      title: task.name,
      checked: task.completed,
      completedAt: task.completedAt,
    })),
  ].map(item => ({
    ...item,
    transitionFromId: transitionFrom[item.id],
    isRemoving: pendingIds.has(item.id),
  }));
  // Array.sort is stable, so items keep their saved order inside a section;
  // completed rows are sorted by the list itself.
  const items = isGrouped
    ? [...baseItems].sort((a, b) =>
        compareGrocerySections(
          getGrocerySection(a.title),
          getGrocerySection(b.title),
        ),
      )
    : baseItems;

  // Progress counts only today's recurring instances: one-off tasks and
  // instances completed on an earlier day stay listed but are left out.
  const progressItems = items.filter(item => {
    const completion = completions.find(({ id }) => id === item.id);
    if (completion) return completion.date === todayYmd;
    return !isOneOff(item.id);
  });
  const completedCount = progressItems.filter(item => item.checked).length;
  const progress = {
    total: progressItems.length,
    done: completedCount,
    percent: progressItems.length
      ? (completedCount / progressItems.length) * 100
      : 0,
  };

  const updateOneOff = (id: string, changes: Partial<ChecklistItem>) =>
    setOneOffTasks(prev =>
      prev.map(task => (task.id === id ? { ...task, ...changes } : task)),
    );

  const importTasks = async (imported: unknown) => {
    if (!homeId) return;
    const res = await send(TASKS_API.RECURRING_IMPORT, HTTP_METHOD.POST, {
      homeId,
      list,
      tasks: imported,
    });
    const result = await res.json();
    if (!Array.isArray(result)) return;
    const [active, archived] = splitArchived(result);
    setTasks(active);
    setArchivedTasks(archived);
  };

  const addOneOff = async (name: string) => {
    if (!homeId) return;
    const res = await send(oneOffEndpoint, HTTP_METHOD.POST, {
      name,
      homeId,
    });
    const created = await res.json();
    if (created?.id) setOneOffTasks(prev => [created, ...prev]);
  };

  const toggleOneOff = (task: ChecklistItem) => {
    const completed = !task.completed;
    updateOneOff(task.id, {
      completed,
      completedAt: completed ? new Date().toISOString() : null,
    });
    write(
      task.id,
      async () =>
        assertOk(
          await send(oneOffEndpoint, HTTP_METHOD.PATCH, {
            id: task.id,
            completed,
          }),
        ),
      () =>
        updateOneOff(task.id, {
          completed: task.completed,
          completedAt: task.completedAt,
        }),
    );
  };

  const setTaskAssignee = (taskId: string, assignedUserId: string | null) =>
    setTasks(prev =>
      prev.map(task =>
        task.id === taskId ? { ...task, assignedUserId } : task,
      ),
    );

  // The temporary id is swapped for the stored completion's id once known, so
  // the instance never shares a key with the pending row. The task's assignee
  // moves onto the completion, so the next occurrence starts unassigned.
  const completeInstance = (taskId: string) => {
    const now = new Date();
    const date = toYmd(now);
    const tempId = `pending-${taskId}-${date}`;
    const assignedUserId =
      tasks.find(task => task.id === taskId)?.assignedUserId ?? null;
    continueRow(tempId, taskId);
    setTaskAssignee(taskId, null);
    setCompletions(prev => [
      ...prev,
      {
        id: tempId,
        taskId,
        date,
        completedAt: now.toISOString(),
        assignedUserId,
      },
    ]);
    write(
      tempId,
      async () => {
        const res = assertOk(
          await send(TASKS_API.COMPLETIONS, HTTP_METHOD.POST, {
            taskId,
            date,
            completed: true,
          }),
        );
        const saved: TaskCompletion = await res.json();
        if (!saved?.id) return;
        continueRow(saved.id, tempId);
        setCompletions(prev =>
          prev.map(entry => (entry.id === tempId ? saved : entry)),
        );
      },
      () => {
        continueRow(taskId, tempId);
        setTaskAssignee(taskId, assignedUserId);
        setCompletions(prev => prev.filter(({ id }) => id !== tempId));
      },
    );
  };

  // Reopening brings back the task's pending row under the task id; the
  // removed completion's assignee is not restored onto it.
  const reopenInstance = (completion: TaskCompletion) => {
    continueRow(completion.taskId, completion.id);
    setCompletions(prev => prev.filter(({ id }) => id !== completion.id));
    write(
      completion.taskId,
      async () =>
        assertOk(
          await send(TASKS_API.COMPLETIONS, HTTP_METHOD.POST, {
            taskId: completion.taskId,
            date: completion.date,
            completed: false,
          }),
        ),
      () => {
        continueRow(completion.id, completion.taskId);
        setCompletions(prev => [...prev, completion]);
      },
    );
  };

  const toggle = (item: CheckListItem) => {
    if (isPending(item.id)) return;
    const oneOff = oneOffTasks.find(task => task.id === item.id);
    if (oneOff) {
      toggleOneOff(oneOff);
      return;
    }
    const completion = completions.find(({ id }) => id === item.id);
    if (completion) reopenInstance(completion);
    else completeInstance(item.id);
  };

  const deleteOneOff = (id: string) => {
    setOneOffTasks(prev => prev.filter(task => task.id !== id));
    send(oneOffEndpoint, HTTP_METHOD.DELETE, { id });
  };

  const renameOneOff = (id: string, name: string) => {
    updateOneOff(id, { name });
    send(oneOffEndpoint, HTTP_METHOD.PATCH, { id, name });
  };

  // The list mixes both kinds, so a drop only reorders when both rows belong
  // to the same one; the moved index is taken from the full array so recurring
  // tasks without a pending instance keep their place. Completed instances
  // match neither kind.
  const reorder = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const move = <T extends { id: string }>(list: T[]) =>
      arrayMove(
        list,
        list.findIndex(task => task.id === active.id),
        list.findIndex(task => task.id === over.id),
      );
    if (isOneOff(String(active.id)) && isOneOff(String(over.id))) {
      const next = move(oneOffTasks);
      setOneOffTasks(next);
      send(oneOffEndpoint, HTTP_METHOD.PATCH, { order: toPositions(next) });
    } else if (isTask(String(active.id)) && isTask(String(over.id))) {
      const next = move(tasks);
      setTasks(next);
      send(TASKS_API.RECURRING, HTTP_METHOD.PATCH, {
        order: toPositions(next),
      });
    }
  };

  const saveTask = async ({
    id,
    title,
    days,
    monthlyNth = null,
    monthlyDates = null,
    onceDate = null,
    annualDate = null,
  }: TaskDraft) => {
    if (id) {
      setTasks(prev =>
        prev.map(task =>
          task.id === id
            ? {
                ...task,
                title,
                days,
                monthlyNth,
                monthlyDates,
                onceDate,
                annualDate,
              }
            : task,
        ),
      );
      send(TASKS_API.RECURRING, HTTP_METHOD.PATCH, {
        id,
        title,
        days,
        monthlyNth,
        monthlyDates,
        onceDate,
        annualDate,
      });
      return;
    }
    if (!homeId) return;
    const res = await send(TASKS_API.RECURRING, HTTP_METHOD.POST, {
      homeId,
      list,
      title,
      days,
      monthlyNth,
      monthlyDates,
      onceDate,
      annualDate,
    });
    const created = await res.json();
    if (created?.id) setTasks(prev => [created, ...prev]);
  };

  // A one-off item edited through the schedule dialog becomes a recurring task
  // (a single occurrence for "Does not repeat") and the item is removed.
  const convertOneOff = async (oneOffId: string, draft: TaskDraft) => {
    await saveTask({ ...draft, id: null });
    deleteOneOff(oneOffId);
  };

  const deleteTask = (id: string) => {
    const removed = tasks.find(task => task.id === id);
    setTasks(prev => prev.filter(task => task.id !== id));
    if (removed)
      setArchivedTasks(prev => [
        ...prev,
        { ...removed, archivedAt: new Date().toISOString() },
      ]);
    send(TASKS_API.RECURRING, HTTP_METHOD.DELETE, { id });
  };

  // A completed instance carries its own assignee; a pending one uses its task.
  const getAssignedUserId = (id: string) =>
    (
      completions.find(entry => entry.id === id) ??
      oneOffTasks.find(task => task.id === id) ??
      tasks.find(task => task.id === id)
    )?.assignedUserId ?? null;

  const assign = (id: string, assignedUserId: string | null) => {
    if (isOneOff(id)) {
      updateOneOff(id, { assignedUserId });
      send(oneOffEndpoint, HTTP_METHOD.PATCH, { id, assignedUserId });
      return;
    }
    if (completions.some(entry => entry.id === id)) {
      setCompletions(prev =>
        prev.map(entry =>
          entry.id === id ? { ...entry, assignedUserId } : entry,
        ),
      );
      send(TASKS_API.COMPLETIONS, HTTP_METHOD.PATCH, { id, assignedUserId });
      return;
    }
    setTaskAssignee(id, assignedUserId);
    send(TASKS_API.RECURRING, HTTP_METHOD.PATCH, { id, assignedUserId });
  };

  // A recurring instance, pending or completed, edits its task; a one-off item
  // starts as a single occurrence today, which saving turns into a recurring
  // task. Archived tasks are no longer editable.
  const getEditDraft = (item: CheckListItem): TaskDraft | null => {
    if (isOneOff(item.id)) {
      return {
        id: item.id,
        title: oneOffTasks.find(({ id }) => id === item.id)?.name ?? item.title,
        days: ALL_DAYS,
        monthlyNth: null,
        monthlyDates: null,
        onceDate: toDateKey(new Date()),
      };
    }
    const taskId =
      completions.find(({ id }) => id === item.id)?.taskId ?? item.id;
    return tasks.find(({ id }) => id === taskId) ?? null;
  };

  return {
    loading,
    items,
    tasks,
    members,
    progress,
    pendingIds,
    isOneOff,
    getAssignedUserId,
    getEditDraft,
    addOneOff,
    toggle,
    renameOneOff,
    deleteOneOff,
    reorder,
    saveTask,
    convertOneOff,
    deleteTask,
    importTasks,
    assign,
  };
};
