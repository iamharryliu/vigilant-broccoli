-- One-off items become recurring tasks with a single occurrence (`once_date`),
-- so every task list lives in home_recurring_tasks and home_list_items is
-- dropped. A pending item keeps its id as the task id and is dated the day
-- before its creation (UTC), which is pending in every timezone and, being
-- earlier than its creation day, is not shown as missed. A completed item
-- becomes an archived task with one completion, so it stays in Completed under
-- its title. One-off items follow the recurring tasks of their home and list.
-- `on conflict` makes a re-run before the table is dropped safe.
with ranked as (
  select
    i.*,
    coalesce(
      (
        select max(r.position) + 1
        from home_recurring_tasks r
        where r.home_id = i.home_id and r.list = i.list
      ),
      0
    ) + row_number() over (
      partition by i.home_id, i.list
      order by i.position, i.created_at
    ) - 1 as new_position
  from home_list_items i
)
insert into home_recurring_tasks
  (id, home_id, list, title, days, position, once_date, assigned_user_id, archived_at, created_at, updated_at)
select
  id,
  home_id,
  list,
  name,
  '{0,1,2,3,4,5,6}',
  new_position,
  (created_at at time zone 'UTC')::date - 1,
  case when completed then null else assigned_user_id end,
  case when completed then coalesce(completed_at, updated_at) end,
  created_at,
  updated_at
from ranked
on conflict (id) do nothing;

insert into home_recurring_task_completions
  (task_id, home_id, date, assigned_user_id, created_at)
select
  id,
  home_id,
  (coalesce(completed_at, updated_at) at time zone 'UTC')::date,
  assigned_user_id,
  coalesce(completed_at, updated_at)
from home_list_items
where completed
on conflict (task_id, date) do nothing;

drop table home_list_items;
