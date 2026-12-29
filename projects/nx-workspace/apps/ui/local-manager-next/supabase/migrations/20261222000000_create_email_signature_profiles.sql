-- Per-user contact details (phone, website, links) that fill the profile
-- placeholders of every email signature. Read and written only through the
-- service-role key (supabaseAdmin), scoped by the signed-in user's email; RLS
-- is enabled with NO policies so the publishable key can never read them.
create table email_signature_profiles (
  user_email text primary key,
  profile jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table email_signature_profiles enable row level security;
