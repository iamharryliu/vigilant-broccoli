import {
  ALL_DAYS,
  TaskSchedule,
  getMaxOccurrenceGapDays,
  occursOn,
} from '@vigilant-broccoli/react-lib-tasks/recurrence';
import { toYmd } from '../../lib/date-utils';
import { TASK_LIST, TaskListKey } from '../../lib/task-lists';

export type RecurringTask = TaskSchedule & {
  id: string;
  title: string;
  /** ISO timestamp; its local date bounds the first pending instance. */
  createdAt?: string;
  /** Assignee of the pending occurrence only; cleared when it is completed. */
  assignedUserId?: string | null;
  /** Set once the task is removed; its completions stay in Completed. */
  archivedAt?: string | null;
};

/** One completed occurrence of a recurring task. */
export type TaskCompletion = {
  id: string;
  taskId: string;
  /** Client-local YYYY-MM-DD the occurrence was completed on. */
  date: string;
  /** ISO timestamp the completion was recorded; groups it in Completed. */
  completedAt: string;
  /** This occurrence's assignee, copied from the task on completion. */
  assignedUserId: string | null;
};

export type DefaultTask = Omit<
  RecurringTask,
  'id' | 'assignedUserId' | 'createdAt' | 'archivedAt'
>;

/** An accepted home member (owner included) a task can be assigned to. */
export type TaskAssignee = {
  userId: string;
  email: string;
  displayName: string | null;
};

export const getAssigneeLabel = ({ displayName, email }: TaskAssignee) =>
  displayName || email;

export const toDefaultTask = ({
  title,
  days,
  monthlyNth,
  monthlyDates,
  onceDate,
  annualDate,
}: RecurringTask): DefaultTask => ({
  title,
  days,
  ...(monthlyNth && { monthlyNth }),
  ...(monthlyDates && { monthlyDates }),
  ...(onceDate && { onceDate }),
  ...(annualDate && { annualDate }),
});

const fromYmd = (ymd: string) => {
  const [year, month, day] = ymd.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/**
 * Occurrence date (YYYY-MM-DD) of the task's single pending instance on
 * `today`, or null. A pending instance exists when a scheduled day falls
 * after the latest completion (or on/after the creation date with none) and
 * on/before today; the earliest such day is returned so a missed occurrence
 * carries over.
 */
export const getPendingOccurrenceDate = (
  task: RecurringTask,
  completions: TaskCompletion[],
  today: Date,
): string | null => {
  const latest = completions
    .filter(({ taskId }) => taskId === task.id)
    .reduce<string | null>(
      (max, { date }) => (max === null || date > max ? date : max),
      null,
    );
  // A one-time task stays pending from its date until completed, however
  // long ago that date was; the scan below only looks back one repeat gap.
  if (task.onceDate)
    return !latest && task.onceDate <= toYmd(today) ? task.onceDate : null;
  const cursor = latest
    ? fromYmd(latest)
    : task.createdAt
      ? new Date(new Date(task.createdAt).setHours(0, 0, 0, 0))
      : null;
  if (!cursor) return occursOn(task, today) ? toYmd(today) : null;
  if (latest) cursor.setDate(cursor.getDate() + 1);

  const end = fromYmd(toYmd(today));
  const scanDays = getMaxOccurrenceGapDays(task);
  for (let i = 0; i < scanDays && cursor <= end; i++) {
    if (occursOn(task, cursor)) return toYmd(cursor);
    cursor.setDate(cursor.getDate() + 1);
  }
  return null;
};

/** Short label such as "Nov 5" for a missed instance's scheduled date. */
export const formatInstanceDate = (ymd: string) =>
  fromYmd(ymd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const TASKS_API = {
  RECURRING: '/api/tasks/recurring',
  RECURRING_IMPORT: '/api/tasks/recurring/import',
  COMPLETIONS: '/api/tasks/completions',
};

/** A list item is a task with a single occurrence, pending from today. */
export const toOneOffTaskBody = (
  homeId: number | string,
  list: TaskListKey,
  title: string,
) => ({ homeId, list, title, days: ALL_DAYS, onceDate: toYmd(new Date()) });

/**
 * Whether a task is still open: not archived, and, when it has a single
 * occurrence, not completed yet.
 */
export const isOpenTask = (
  { archivedAt, onceDate, id }: RecurringTask,
  completedTaskIds: Set<string>,
) => !archivedAt && !(onceDate && completedTaskIds.has(id));

/**
 * Whether a task is a plain list item: a single occurrence dated no later than
 * the day it was created, as opposed to one scheduled ahead. Items are listed
 * like one-off rows, never counted in progress and never shown as missed.
 */
export const isOneOffTask = ({ onceDate, createdAt }: RecurringTask) =>
  !!onceDate && !!createdAt && onceDate <= toYmd(new Date(createdAt));

// What differs between the lists: the copy around them. Recurring tasks and
// completions take a `list` parameter.
export const LIST_CONFIG = {
  [TASK_LIST.HOME_TASKS]: {
    addPlaceholder: 'TASKS.ADD_PLACEHOLDER',
    emptyLabel: 'TASKS.NO_DUE_TODAY',
    listId: 'recurring-tasks',
  },
  [TASK_LIST.KITCHEN_TASKS]: {
    addPlaceholder: 'KITCHEN_CHORES.ADD_PLACEHOLDER',
    emptyLabel: 'KITCHEN_CHORES.EMPTY',
    listId: 'kitchen-tasks',
  },
  [TASK_LIST.GROCERY]: {
    addPlaceholder: 'GROCERY.ADD_PLACEHOLDER',
    emptyLabel: 'GROCERY.EMPTY',
    listId: 'grocery',
  },
} as const;

/** `list` scopes the recurring tasks and completions of one task list. */
export const withList = (url: string, homeId: number | string, list: string) =>
  `${url}?homeId=${homeId}&list=${list}`;

// Tasks lived in localStorage before they moved to Supabase; the keys are
// removed once so stale copies do not linger in the browser.
export const LEGACY_TASK_STORAGE_KEYS = [
  'home:recurring-tasks',
  'home:recurring-tasks-done',
  'home:one-off-tasks',
];
