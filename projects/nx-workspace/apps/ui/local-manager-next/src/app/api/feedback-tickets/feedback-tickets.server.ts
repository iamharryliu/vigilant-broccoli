import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  AGENT_SOLVE_OPTIONS,
  AgentSolveOption,
} from '../../constants/agent-solve';
import type { FeedbackTicket } from '../../constants/feedback-tickets';
import { supabaseAdmin } from '../../../lib/supabase-admin';

export const FEEDBACK_TICKETS_TABLE = 'feedback_tickets';
export const FEEDBACK_TICKET_COLUMNS =
  'id, app, type, message, url, user_agent, console_errors, status, solve_option, agent_run_id, pr_url, created_at';

type FeedbackTicketRow = {
  id: string;
  app: string;
  type: string;
  message: string;
  url: string;
  user_agent: string;
  console_errors: unknown;
  status: string;
  solve_option: string | null;
  agent_run_id: string | null;
  pr_url: string | null;
  created_at: string;
};

export const toFeedbackTicket = (row: FeedbackTicketRow): FeedbackTicket => ({
  id: row.id,
  app: row.app,
  type: row.type,
  message: row.message,
  url: row.url,
  userAgent: row.user_agent,
  // jsonb is untyped; keep only strings so the UI never renders objects.
  consoleErrors: Array.isArray(row.console_errors)
    ? row.console_errors.filter(
        (entry): entry is string => typeof entry === 'string',
      )
    : [],
  status: row.status,
  // The column CHECK mirrors AGENT_SOLVE_OPTION; drop anything else so a
  // drifted value falls back to inference from agent_run_id.
  solveOption: AGENT_SOLVE_OPTIONS.includes(
    row.solve_option as AgentSolveOption,
  )
    ? (row.solve_option as AgentSolveOption)
    : null,
  agentRunId: row.agent_run_id,
  prUrl: row.pr_url,
  createdAt: row.created_at,
});

export const jsonError = (error: string, status: number) =>
  Response.json({ error }, { status });

export const unauthorized = () =>
  jsonError('Unauthorized', HTTP_STATUS_CODES.UNAUTHORIZED);

export const forbidden = () =>
  jsonError('Forbidden', HTTP_STATUS_CODES.FORBIDDEN);

export const notFound = () =>
  jsonError('Not found', HTTP_STATUS_CODES.INVALID_PATH);

// Postgres rejects a non-uuid id with 22P02; treat it like a missing row.
const INVALID_TEXT_REPRESENTATION = '22P02';

type TicketResult =
  | { ticket: FeedbackTicket; response?: never }
  | { ticket?: never; response: Response };

const toTicketResult = ({
  data,
  error,
}: {
  data: FeedbackTicketRow | null;
  error: { code: string; message: string } | null;
}): TicketResult => {
  if (error && error.code !== INVALID_TEXT_REPRESENTATION)
    return {
      response: jsonError(
        error.message,
        HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
      ),
    };
  if (error || !data) return { response: notFound() };
  return { ticket: toFeedbackTicket(data) };
};

export const loadFeedbackTicket = async (id: string) =>
  toTicketResult(
    await supabaseAdmin
      .from(FEEDBACK_TICKETS_TABLE)
      .select(FEEDBACK_TICKET_COLUMNS)
      .eq('id', id)
      .maybeSingle(),
  );

export const deleteFeedbackTicket = async (id: string) =>
  toTicketResult(
    await supabaseAdmin
      .from(FEEDBACK_TICKETS_TABLE)
      .delete()
      .eq('id', id)
      .select(FEEDBACK_TICKET_COLUMNS)
      .maybeSingle(),
  );

export const updateFeedbackTicket = async (
  id: string,
  fields: Partial<
    Pick<
      FeedbackTicketRow,
      'status' | 'solve_option' | 'agent_run_id' | 'pr_url'
    >
  >,
) =>
  toTicketResult(
    await supabaseAdmin
      .from(FEEDBACK_TICKETS_TABLE)
      .update(fields)
      .eq('id', id)
      .select(FEEDBACK_TICKET_COLUMNS)
      .maybeSingle(),
  );
