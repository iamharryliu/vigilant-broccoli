-- A repeating task's schedule (react-lib-tasks' TaskSchedule); null for a
-- one-off task. Completing a repeating task adds the next occurrence as a new
-- row, so each row is still a single instance.
alter table app_tasks add column if not exists recurrence jsonb;
