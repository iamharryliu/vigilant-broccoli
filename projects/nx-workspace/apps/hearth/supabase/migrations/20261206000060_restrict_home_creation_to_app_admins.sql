-- app_admins has RLS with no policies, so the check runs as the definer.
create or replace function is_app_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from app_admins where app_admins.user_id = auth.uid()
  );
$$;

-- Split the owner "for all" policy so only INSERT needs an app admin; owners
-- keep reading, updating and deleting their homes.
drop policy if exists "owners can manage their own homes" on homes;

create policy "owners can read their own homes"
  on homes for select
  to authenticated
  using (auth.uid() = user_id);

create policy "app admins can create homes"
  on homes for insert
  to authenticated
  with check (auth.uid() = user_id and is_app_admin());

create policy "owners can update their own homes"
  on homes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "owners can delete their own homes"
  on homes for delete
  to authenticated
  using (auth.uid() = user_id);
