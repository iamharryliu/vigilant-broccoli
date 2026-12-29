create table home_creation_invites (
  id bigint generated always as identity primary key,
  email text not null unique,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  used_at timestamptz
);

-- No policies: only the server's service-role client reads or writes invites,
-- so a signed-in user can neither list them nor grant themselves one.
alter table home_creation_invites enable row level security;

create or replace function has_home_creation_invite()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from home_creation_invites
    where lower(email) = lower(auth.jwt() ->> 'email')
      and used_at is null
  );
$$;

drop policy if exists "app admins can create homes" on homes;

create policy "app admins and invitees can create homes"
  on homes for insert
  to authenticated
  with check (
    auth.uid() = user_id and (is_app_admin() or has_home_creation_invite())
  );

-- Creating a home spends the invitee's one-time invite.
create or replace function consume_home_creation_invite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update home_creation_invites
    set used_at = now()
    where lower(email) = lower(auth.jwt() ->> 'email')
      and used_at is null;
  return new;
end;
$$;

create trigger homes_consume_creation_invite
  after insert on homes
  for each row execute function consume_home_creation_invite();
