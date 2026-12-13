create table app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

-- No policies: only the server's service-role client reads or writes this
-- table, so a signed-in user can neither list admins nor grant themselves.
alter table app_admins enable row level security;
