-- First local YYYY-MM-DD a repeating task's occurrence counts (client-sent, so
-- it follows the member's timezone): the day its schedule was set, then the day
-- after each completion. The pending instance is computed from it, so a
-- repeating task is one row and no next-occurrence row is stored.
alter table app_tasks add column if not exists recurrence_from text;
