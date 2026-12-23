import { NextRequest } from 'next/server';
import {
  FEEDBACK_STATUS,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { getUserEmail } from '../../../../../libs/server-auth';
import { supabaseAdmin } from '../../../../lib/supabase-admin';
import {
  FEEDBACK_TICKET_COLUMNS,
  FEEDBACK_TICKETS_TABLE,
  jsonError,
  notFound,
  toFeedbackTicket,
  unauthorized,
} from '../feedback-tickets.server';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

const INVALID_TEXT_REPRESENTATION = '22P02';
const STATUSES = Object.values(FEEDBACK_STATUS) as string[];

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  const { id } = await params;

  const { status } = (await request.json().catch(() => ({}))) as {
    status?: string;
  };
  if (!status || !STATUSES.includes(status))
    return jsonError(
      `status must be one of ${STATUSES.join(', ')}`,
      HTTP_STATUS_CODES.BAD_REQUEST,
    );

  const { data, error } = await supabaseAdmin
    .from(FEEDBACK_TICKETS_TABLE)
    .update({ status })
    .eq('id', id)
    .select(FEEDBACK_TICKET_COLUMNS)
    .maybeSingle();
  // Postgres rejects a non-uuid id with 22P02; treat it like a missing row.
  if (error && error.code !== INVALID_TEXT_REPRESENTATION)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  if (error || !data) return notFound();
  return Response.json({ ticket: toFeedbackTicket(data) });
}
