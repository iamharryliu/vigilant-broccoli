'use client';

import { KeyboardEvent, useCallback, useEffect, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { Pencil, Settings, Trash2, UserPlus } from 'lucide-react';
import {
  Badge,
  Button,
  DeleteItemConfirmationDialog,
  Input,
  Progress,
  Skeleton,
  Text,
  useRefetchOnFocus,
} from '@vigilant-broccoli/react-lib';
import {
  CheckList,
  CheckListPanel,
  CheckListItem,
} from '@vigilant-broccoli/react-lib-checklist';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { ALL_DAYS } from '@vigilant-broccoli/react-lib-tasks/recurrence';
import { useTranslation } from '../i18n';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { useAuthHeader, useJsonAuthHeaders } from '../hooks/use-auth-headers';
import { assertOk, usePendingWrites } from '../hooks/use-pending-writes';
import { ChecklistItem } from '../../lib/types';
import { toYmd } from '../../lib/date-utils';
import { TaskManagerDialog } from './TaskManagerDialog';
import { EditTaskDialog, TaskDraft } from './EditTaskDialog';
import { AssignTaskDialog } from './AssignTaskDialog';
import { ChecklistSkeleton } from './ChecklistSkeleton';
import {
  LEGACY_TASK_STORAGE_KEYS,
  RecurringTask,
  TASKS_API,
  TaskAssignee,
  TaskCompletion,
  formatInstanceDate,
  getAssigneeLabel,
  getPendingOccurrenceDate,
} from './tasks.utils';

const ACCEPTED_STATUS = 'accepted';
// Same yellow as the Q3 Eisenhower highlight in react-lib-tasks'
// QUADRANT_COLORS, repeated here so Hearth's Tailwind build generates it.
// Only the left border is yellow: dense rows keep their gray bottom divider.
const RECURRING_ROW_CLASS =
  'bg-yellow-100 dark:bg-yellow-900/20 border-l-4 border-l-yellow-500 pl-2';
const ASSIGNED_ROW_CLASS =
  'bg-blue-100 dark:bg-blue-900/20 border-l-4 border-l-blue-500 pl-2';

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

export function TaskList() {
  const { t } = useTranslation();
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
  const [managerOpen, setManagerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [members, setMembers] = useState<TaskAssignee[]>([]);
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [deletingTask, setDeletingTask] = useState<RecurringTask | null>(null);
  const [assigningItem, setAssigningItem] = useState<CheckListItem | null>(
    null,
  );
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
        `${TASKS_API.RECURRING}?homeId=${homeId}`,
        `${TASKS_API.ONE_OFF}?homeId=${homeId}`,
        `${TASKS_API.COMPLETIONS}?homeId=${homeId}`,
        `/api/homes/${homeId}/members`,
      ].map(async url => (await fetch(url, { headers })).json()),
    );
    const [active, archived] = splitArchived(recurring);
    setTasks(active);
    setArchivedTasks(archived);
    setOneOffTasks(Array.isArray(oneOff) ? oneOff : []);
    setCompletions(Array.isArray(completions) ? completions : []);
    setMembers(toAssignees(homeMembers));
  }, [homeId, token, authHeader]);

  useRefetchOnFocus(fetchTasks, {
    busy: pendingIds.size > 0 || !!editingId,
  });

  useEffect(() => {
    setTasks([]);
    setArchivedTasks([]);
    setOneOffTasks([]);
    setCompletions([]);
    setMembers([]);
    setLoading(true);
    fetchTasks().finally(() => setLoading(false));
  }, [fetchTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
  );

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
  const items: CheckListItem[] = [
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

  // Progress counts only today's recurring instances: one-off tasks and
  // instances completed on an earlier day stay listed but are left out.
  const progressItems = items.filter(item => {
    const completion = completions.find(({ id }) => id === item.id);
    if (completion) return completion.date === todayYmd;
    return !isOneOff(item.id);
  });
  const completedCount = progressItems.filter(item => item.checked).length;
  const progress = progressItems.length
    ? (completedCount / progressItems.length) * 100
    : 0;

  const updateOneOff = (id: string, changes: Partial<ChecklistItem>) =>
    setOneOffTasks(prev =>
      prev.map(task => (task.id === id ? { ...task, ...changes } : task)),
    );

  const importTasks = async (imported: unknown) => {
    if (!homeId) return;
    const res = await send(TASKS_API.RECURRING_IMPORT, HTTP_METHOD.POST, {
      homeId,
      tasks: imported,
    });
    const result = await res.json();
    if (!Array.isArray(result)) return;
    const [active, archived] = splitArchived(result);
    setTasks(active);
    setArchivedTasks(archived);
  };

  const handleAdd = async () => {
    const name = newTitle.trim();
    if (!name || !homeId) return;
    setNewTitle('');
    const res = await send(TASKS_API.ONE_OFF, HTTP_METHOD.POST, {
      name,
      homeId,
    });
    const created = await res.json();
    if (created?.id) setOneOffTasks(prev => [created, ...prev]);
  };

  const handleToggle = (item: CheckListItem) => {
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
          await send(TASKS_API.ONE_OFF, HTTP_METHOD.PATCH, {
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

  const handleDeleteOneOff = (id: string) => {
    setOneOffTasks(prev => prev.filter(task => task.id !== id));
    send(TASKS_API.ONE_OFF, HTTP_METHOD.DELETE, { id });
  };

  const handleStartEdit = (item: CheckListItem) => {
    // Recurring tasks are renamed in the manager dialog.
    if (!isOneOff(item.id)) return;
    setEditingId(item.id);
    setEditingTitle(item.title);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const handleSaveEdit = () => {
    const name = editingTitle.trim();
    if (editingId && name) {
      updateOneOff(editingId, { name });
      send(TASKS_API.ONE_OFF, HTTP_METHOD.PATCH, { id: editingId, name });
    }
    handleCancelEdit();
  };

  // The list mixes both kinds, so a drop only reorders when both rows belong
  // to the same one; the moved index is taken from the full array so recurring
  // tasks without a pending instance keep their place. Completed instances
  // match neither kind.
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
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
      send(TASKS_API.ONE_OFF, HTTP_METHOD.PATCH, { order: toPositions(next) });
    } else if (isTask(String(active.id)) && isTask(String(over.id))) {
      const next = move(tasks);
      setTasks(next);
      send(TASKS_API.RECURRING, HTTP_METHOD.PATCH, {
        order: toPositions(next),
      });
    }
  };

  const handleSaveTask = async ({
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

  const handleDeleteTask = (id: string) => {
    const removed = tasks.find(task => task.id === id);
    setTasks(prev => prev.filter(task => task.id !== id));
    if (removed)
      setArchivedTasks(prev => [
        ...prev,
        { ...removed, archivedAt: new Date().toISOString() },
      ]);
    send(TASKS_API.RECURRING, HTTP_METHOD.DELETE, { id });
  };

  const onNewKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleAdd();
  };

  // A completed instance carries its own assignee; a pending one uses its task.
  const getAssignedUserId = (id: string) =>
    (
      completions.find(entry => entry.id === id) ??
      oneOffTasks.find(task => task.id === id) ??
      tasks.find(task => task.id === id)
    )?.assignedUserId ?? null;

  const handleAssign = (assignedUserId: string | null) => {
    if (!assigningItem) return;
    const { id } = assigningItem;
    setAssigningItem(null);
    if (isOneOff(id)) {
      updateOneOff(id, { assignedUserId });
      send(TASKS_API.ONE_OFF, HTTP_METHOD.PATCH, { id, assignedUserId });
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

  // An assignee who has since left the home is missing from members, so the
  // badge is omitted rather than shown with a bare id.
  const renderItemAccessory = (item: CheckListItem) => {
    const assignedUserId = getAssignedUserId(item.id);
    const assignee = members.find(member => member.userId === assignedUserId);
    return assignee ? (
      <Badge variant="soft" size="1" className="max-w-32 shrink-0 truncate">
        {getAssigneeLabel(assignee)}
      </Badge>
    ) : null;
  };

  // Recurring rows, pending and completed instances alike, are highlighted so
  // they read apart from one-off tasks. An assigned row takes the blue
  // highlight instead, matching the assignee badge's visibility rule.
  const itemClassName = (item: CheckListItem) => {
    const assignedUserId = getAssignedUserId(item.id);
    if (members.some(member => member.userId === assignedUserId))
      return ASSIGNED_ROW_CLASS;
    return isOneOff(item.id) ? '' : RECURRING_ROW_CLASS;
  };

  // A recurring instance, pending or completed, opens its task's dialog; a
  // one-off task opens it with the schedule hidden. Archived tasks are no
  // longer editable.
  const handleEditItem = (item: CheckListItem) => {
    if (isOneOff(item.id)) {
      setTaskDraft({
        id: item.id,
        title: oneOffTasks.find(({ id }) => id === item.id)?.name ?? item.title,
        days: ALL_DAYS,
        monthlyNth: null,
        monthlyDates: null,
      });
      return;
    }
    const taskId =
      completions.find(({ id }) => id === item.id)?.taskId ?? item.id;
    const task = tasks.find(({ id }) => id === taskId);
    if (task) setTaskDraft(task);
  };

  // The checklist's built-in Delete confirms with a generic dialog, so a
  // recurring task, whose deletion ends every future occurrence, gets its own
  // action with a specific confirmation. Completed instances can't be deleted.
  const deleteTaskAction = (item: CheckListItem) => {
    const task = tasks.find(({ id }) => id === item.id);
    return task
      ? [
          {
            label: t('COMMON.DELETE'),
            icon: <Trash2 size={14} />,
            color: 'red' as const,
            onSelect: () => setDeletingTask(task),
          },
        ]
      : [];
  };

  const itemActions = (item: CheckListItem) => [
    {
      label: t('TASKS.ASSIGN'),
      icon: <UserPlus size={14} />,
      onSelect: () => setAssigningItem(item),
    },
    {
      label: t('COMMON.EDIT'),
      icon: <Pencil size={14} />,
      onSelect: () => handleEditItem(item),
    },
    ...deleteTaskAction(item),
  ];

  if (!homeId) return null;

  return (
    <>
      <CheckListPanel
        className="min-h-0 flex-1 gap-3"
        header={
          <>
            <div className="flex items-center gap-3">
              {loading ? (
                <>
                  <Skeleton className="h-2 w-full rounded-full" />
                  <Skeleton className="h-4 w-8 shrink-0 rounded-full" />
                </>
              ) : (
                <>
                  <Progress
                    value={progress}
                    aria-label={t('TASKS.COMPLETED_ARIA')}
                  />
                  <Text size="1" color="gray" className="shrink-0">
                    {t('TASKS.RECURRING_PROGRESS', {
                      done: completedCount,
                      total: progressItems.length,
                    })}
                  </Text>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                className="grow"
                placeholder={t('TASKS.ADD_PLACEHOLDER')}
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                onKeyDown={onNewKeyDown}
              />
              <Button onClick={handleAdd} disabled={!newTitle.trim()}>
                {t('COMMON.ADD')}
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={t('TASKS.MANAGE_ARIA')}
                onClick={() => setManagerOpen(true)}
              >
                <Settings size={16} />
              </Button>
            </div>
          </>
        }
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          {loading ? (
            <ChecklistSkeleton label={t('TASKS.LOADING')} showBadges />
          ) : (
            <CheckList
              items={items}
              enableDragDrop
              listId="recurring-tasks"
              editingItemId={editingId}
              editingItemTitle={editingTitle}
              onToggleCheck={handleToggle}
              onStartEdit={handleStartEdit}
              onEditChange={setEditingTitle}
              onSaveEdit={handleSaveEdit}
              onCancelEdit={handleCancelEdit}
              editor="input"
              rowVariant="dense"
              size="3"
              editCompleted={false}
              storageKeyPrefix="recurring-tasks"
              emptyLabel={t('TASKS.NO_DUE_TODAY')}
              renderItemAccessory={renderItemAccessory}
              itemClassName={itemClassName}
              itemActions={itemActions}
              // Recurring tasks are deleted through itemActions.
              canDeleteItem={item => isOneOff(item.id)}
              onDeleteItem={item => handleDeleteOneOff(item.id)}
            />
          )}
        </DndContext>
      </CheckListPanel>
      <TaskManagerDialog
        open={managerOpen}
        onOpenChange={setManagerOpen}
        tasks={tasks}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onImport={importTasks}
      />
      <EditTaskDialog
        draft={taskDraft}
        onDraftChange={update =>
          setTaskDraft(prev => (prev ? update(prev) : prev))
        }
        titleOnly={!!taskDraft && isOneOff(taskDraft.id ?? '')}
        onSave={task => {
          if (task.id && isOneOff(task.id)) {
            updateOneOff(task.id, { name: task.title });
            send(TASKS_API.ONE_OFF, HTTP_METHOD.PATCH, {
              id: task.id,
              name: task.title,
            });
          } else handleSaveTask(task);
          setTaskDraft(null);
        }}
        onClose={() => setTaskDraft(null)}
      />
      <DeleteItemConfirmationDialog
        open={!!deletingTask}
        onOpenChange={open => !open && setDeletingTask(null)}
        title={t('TASKS.DELETE_TASK_TITLE')}
        description={t('TASKS.DELETE_TASK_DESCRIPTION', {
          title: deletingTask?.title ?? '',
        })}
        confirmLabel={t('COMMON.DELETE')}
        cancelLabel={t('COMMON.CANCEL')}
        deleteItem={async () => {
          if (deletingTask) handleDeleteTask(deletingTask.id);
          setDeletingTask(null);
        }}
      />
      <AssignTaskDialog
        taskTitle={assigningItem?.title ?? null}
        assignedUserId={
          assigningItem ? getAssignedUserId(assigningItem.id) : null
        }
        members={members}
        onAssign={handleAssign}
        onClose={() => setAssigningItem(null)}
      />
    </>
  );
}
