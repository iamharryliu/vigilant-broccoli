-- Language learning progress synced between devices: one row holding the
-- view's stored values keyed by their localStorage key.
create table language_learning_state (
  id text primary key default 'singleton',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into language_learning_state (id) values ('singleton');

-- No policies: only the apps' service-role client, behind their own sign-in
-- check, reads or writes it; the public key gets nothing.
alter table language_learning_state enable row level security;
