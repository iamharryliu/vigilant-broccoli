// Values of the `list` column on `home_list_items` and `home_recurring_tasks`.
// Kitchen chores are part of the home tasks list.
export const TASK_LIST = {
  HOME_TASKS: 'home-tasks',
  GROCERY: 'grocery',
} as const;

export type TaskListKey = (typeof TASK_LIST)[keyof typeof TASK_LIST];

const TASK_LIST_KEYS: string[] = Object.values(TASK_LIST);

export const isTaskList = (value: unknown): value is TaskListKey =>
  typeof value === 'string' && TASK_LIST_KEYS.includes(value);

// Requests without a list keep addressing the home tasks, as before lists existed.
export const toTaskList = (value: unknown): TaskListKey =>
  isTaskList(value) ? value : TASK_LIST.HOME_TASKS;
