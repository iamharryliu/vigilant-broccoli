import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getRequestUser } from '../../../../../../libs/server-auth';
import { supabaseAdmin } from '../../../../../lib/supabase-admin';
import {
  EMAIL_SIGNATURES_TABLE,
  findUserSignature,
  gmailErrorResponse,
  jsonError,
  notFound,
  pushSignatureToGmail,
  unauthorized,
} from '../../email-signatures.server';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  const user = await getRequestUser(request);
  if (!user) return unauthorized();
  const { id } = await params;

  const signature = await findUserSignature(user.email, id);
  if (!signature) return notFound();

  try {
    await pushSignatureToGmail(request, user, signature.template);
  } catch (error) {
    return gmailErrorResponse(error);
  }

  // Unselect first: a partial unique index allows one selected row per user.
  const now = new Date().toISOString();
  const { error: unselectError } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .update({ is_selected: false, updated_at: now })
    .eq('user_email', user.email)
    .eq('is_selected', true)
    .neq('id', id);
  if (unselectError)
    return jsonError(
      unselectError.message,
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
    );

  const { error } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .update({ is_selected: true, updated_at: now })
    .eq('user_email', user.email)
    .eq('id', id);
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json({ selectedId: id });
}
