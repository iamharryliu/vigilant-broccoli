-- Which Solve with agent option started a ticket's run, written only by
-- local-manager-next with the service-role key; the public feedback-service
-- never writes it. The CHECK values must stay in step with AGENT_SOLVE_OPTION
-- in apps/ui/local-manager-next/src/app/constants/agent-solve.ts. Older rows
-- stay null and fall back to inferring the option from agent_run_id.
alter table feedback_tickets
  add column solve_option text
  check (
    solve_option is null
    or solve_option in ('github-actions', 'local-docker', 'code-server-vm', 'local-tmux')
  );
