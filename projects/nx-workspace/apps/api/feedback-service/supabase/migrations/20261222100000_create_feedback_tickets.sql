-- Feedback tickets submitted from the FeedbackButton widget through the public
-- feedback-service. Written only by the service with the service-role key. RLS
-- is enabled with NO policies so the publishable key can never read or write
-- tickets from the browser; the text is untrusted visitor input.
create table feedback_tickets (
  id uuid primary key default gen_random_uuid(),
  app text not null,
  type text not null check (type in ('bug', 'ui', 'idea')),
  message text not null,
  url text not null,
  user_agent text not null,
  console_errors jsonb,
  screenshot text,
  status text not null default 'open',
  agent_run_id text,
  pr_url text,
  created_at timestamptz not null default now()
);

create index idx_feedback_tickets_app_status on feedback_tickets(app, status);

alter table feedback_tickets enable row level security;
