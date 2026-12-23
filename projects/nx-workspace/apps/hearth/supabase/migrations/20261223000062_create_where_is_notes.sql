create table where_is_notes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references where_is_items(id) on delete cascade,
  home_id integer not null references homes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  category text check (category in ('low_supply', 'checked_out')),
  created_at timestamptz default now()
);

create index where_is_notes_item_id_idx on where_is_notes(item_id);

alter table where_is_notes enable row level security;

create policy "owner can manage where_is_notes"
  on where_is_notes for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "home members can manage where_is_notes"
  on where_is_notes for all
  to authenticated
  using (is_home_member(home_id) or is_home_owner(home_id))
  with check (is_home_member(home_id) or is_home_owner(home_id));
