import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import type { FeedbackTicket } from '../../constants/feedback-tickets';

export const FEEDBACK_TICKETS_TABLE = 'feedback_tickets';
export const FEEDBACK_TICKET_COLUMNS =
  'id, app, type, message, url, user_agent, console_errors, status, created_at';

type FeedbackTicketRow = {
  id: string;
  app: string;
  type: string;
  message: string;
  url: string;
  user_agent: string;
  console_errors: unknown;
  status: string;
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
  createdAt: row.created_at,
});

export const jsonError = (error: string, status: number) =>
  Response.json({ error }, { status });

export const unauthorized = () =>
  jsonError('Unauthorized', HTTP_STATUS_CODES.UNAUTHORIZED);

export const notFound = () =>
  jsonError('Not found', HTTP_STATUS_CODES.INVALID_PATH);
