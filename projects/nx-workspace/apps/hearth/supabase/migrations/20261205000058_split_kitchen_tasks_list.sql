-- Kitchen tasks are their own list again: the same tables, a third `list` value.
alter table home_list_items drop constraint home_list_items_list_check;
alter table home_list_items
  add constraint home_list_items_list_check
  check (list in ('home-tasks', 'kitchen-tasks', 'grocery'));

alter table home_recurring_tasks drop constraint home_recurring_tasks_list_check;
alter table home_recurring_tasks
  add constraint home_recurring_tasks_list_check
  check (list in ('home-tasks', 'kitchen-tasks', 'grocery'));

-- Rows copied from kitchen_chore_items keep their ids, so they identify the chores.
update home_list_items
set list = 'kitchen-tasks'
where list = 'home-tasks'
  and id in (select id from kitchen_chore_items);
