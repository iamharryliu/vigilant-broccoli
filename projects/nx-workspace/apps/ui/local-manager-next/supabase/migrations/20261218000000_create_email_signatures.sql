-- Per-user email signatures for the Settings → Email Management signature manager. Read
-- and written only through the service-role key (supabaseAdmin), scoped by the
-- signed-in user's email. RLS is enabled with NO policies so the publishable
-- key can never read another user's signatures from the browser.
create table email_signatures (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  label text not null,
  template text not null,
  is_selected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_email_signatures_user_email on email_signatures(user_email);

-- At most one selected (live in Gmail) signature per user.
create unique index idx_email_signatures_one_selected
  on email_signatures(user_email)
  where is_selected;

alter table email_signatures enable row level security;

-- Unselect and select in one transaction so a failure between the two updates
-- cannot leave a user with no selected signature. Unselect runs first because
-- the partial unique index above is checked per row.
create function select_email_signature(p_user_email text, p_id uuid)
returns void
language plpgsql
as $$
begin
  update email_signatures
    set is_selected = false, updated_at = now()
    where user_email = p_user_email and is_selected and id <> p_id;
  update email_signatures
    set is_selected = true, updated_at = now()
    where user_email = p_user_email and id = p_id;
end;
$$;

revoke execute on function select_email_signature(text, uuid) from public, anon, authenticated;
