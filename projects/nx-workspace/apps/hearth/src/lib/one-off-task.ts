import { ALL_DAYS } from '@vigilant-broccoli/react-lib-tasks/recurrence';
import { TaskListKey } from './task-lists';

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * `once_date` of an item added on the server: the client's local day when it
 * sent one, otherwise yesterday (UTC), which is pending in every timezone
 * where today's UTC date can still be tomorrow locally.
 */
export const resolveOnceDate = (date?: string | null) =>
  date && DATE_PATTERN.test(date)
    ? date
    : new Date(Date.now() - DAY_MS).toISOString().slice(0, 10);

/** A one-off item is a recurring task with a single occurrence. */
export const toOneOffTaskRow = ({
  homeId,
  list,
  title,
  onceDate,
  position = 0,
}: {
  homeId: string | number;
  list: TaskListKey;
  title: string;
  onceDate: string;
  position?: number;
}) => ({
  home_id: homeId,
  list,
  title,
  days: ALL_DAYS,
  once_date: onceDate,
  position,
});
