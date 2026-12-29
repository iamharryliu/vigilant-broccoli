import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getUserEmail } from '../../../../libs/server-auth';
import { supabaseAdmin } from '../../../lib/supabase-admin';
import {
  FEEDBACK_TICKET_COLUMNS,
  FEEDBACK_TICKETS_TABLE,
  jsonError,
  toFeedbackTicket,
  unauthorized,
} from './feedback-tickets.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();

  const params = request.nextUrl.searchParams;
  let query = supabaseAdmin
    .from(FEEDBACK_TICKETS_TABLE)
    .select(FEEDBACK_TICKET_COLUMNS)
    .order('created_at', { ascending: false });
  for (const field of ['app', 'status', 'type']) {
    const value = params.get(field);
    if (value) query = query.eq(field, value);
  }

  const { data, error } = await query;
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json({ tickets: data.map(toFeedbackTicket) });
}
