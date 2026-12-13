-- One-off items of every task list in a single table: `list` says which one.
-- home_one_off_tasks, grocery_items and kitchen_chore_items had the same shape,
-- and kitchen chores now live in the home tasks list. The old tables are kept
-- (and no longer written) until a later cleanup drops them.
create table home_list_items (
  id uuid primary key default gen_random_uuid(),
  list text not null check (list in ('home-tasks', 'grocery')),
  name text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  position integer not null default 0,
  home_id bigint not null references homes(id) on delete cascade,
  assigned_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index home_list_items_home_list_idx
  on home_list_items (home_id, list, position);

alter table home_list_items enable row level security;

create policy "Users can manage list items for their homes"
  on home_list_items
  for all
  using (
    home_id in (
      select id from homes where user_id = auth.uid()
      union
      select home_id from home_members where user_id = auth.uid() and status = 'accepted'
    )
  );

-- Ids are kept, and `on conflict` makes a re-run before the code switch safe.
insert into home_list_items
  (id, list, name, completed, completed_at, position, home_id, assigned_user_id, created_at, updated_at)
select id, 'home-tasks', name, completed, completed_at, position, home_id, assigned_user_id, created_at, updated_at
from home_one_off_tasks
on conflict (id) do nothing;

insert into home_list_items
  (id, list, name, completed, completed_at, position, home_id, created_at, updated_at)
select id, 'grocery', name, completed, completed_at, position, home_id, created_at, updated_at
from grocery_items
on conflict (id) do nothing;

-- Kitchen chores follow the home tasks of their home: shifted so the lowest
-- chore position lands just after the highest home task position.
insert into home_list_items
  (id, list, name, completed, completed_at, position, home_id, created_at, updated_at)
select
  k.id,
  'home-tasks',
  k.name,
  k.completed,
  k.completed_at,
  k.position
    + coalesce((select max(o.position) from home_one_off_tasks o where o.home_id = k.home_id), -1)
    - (select min(k2.position) from kitchen_chore_items k2 where k2.home_id = k.home_id)
    + 1,
  k.home_id,
  k.created_at,
  k.updated_at
from kitchen_chore_items k
on conflict (id) do nothing;

-- Recurring tasks gain the same discriminator; their completions follow through task_id.
alter table home_recurring_tasks
  add column list text not null default 'home-tasks'
  check (list in ('home-tasks', 'grocery'));

create index home_recurring_tasks_home_list_idx
  on home_recurring_tasks (home_id, list);
