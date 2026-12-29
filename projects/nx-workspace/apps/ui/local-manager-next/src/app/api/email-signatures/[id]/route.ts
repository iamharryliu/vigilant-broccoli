import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getRequestUser } from '../../../../../libs/server-auth';
import { supabaseAdmin } from '../../../../lib/supabase-admin';
import type { EmailSignatureInput } from '../../../constants/email-signatures';
import {
  EMAIL_SIGNATURE_COLUMNS,
  EMAIL_SIGNATURES_TABLE,
  findUserSignature,
  gmailErrorResponse,
  jsonError,
  missingFields,
  notFound,
  pushSignatureToGmail,
  toEmailSignature,
  unauthorized,
} from '../email-signatures.server';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const user = await getRequestUser(request);
  if (!user) return unauthorized();
  const { id } = await params;

  const { label, template } = (await request.json()) as EmailSignatureInput;
  if (!label?.trim() || !template?.trim()) return missingFields();

  const existing = await findUserSignature(user.email, id);
  if (!existing) return notFound();

  // Push before saving so a failed push leaves the stored row matching Gmail.
  let pushed = false;
  if (existing.is_selected) {
    try {
      await pushSignatureToGmail(request, user, template);
      pushed = true;
    } catch (error) {
      return gmailErrorResponse(error);
    }
  }

  const { data, error } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .update({ label, template, updated_at: new Date().toISOString() })
    .eq('user_email', user.email)
    .eq('id', id)
    .select(EMAIL_SIGNATURE_COLUMNS)
    .single();
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json({ signature: toEmailSignature(data), pushed });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const user = await getRequestUser(request);
  if (!user) return unauthorized();
  const { id } = await params;

  const existing = await findUserSignature(user.email, id);
  if (!existing) return notFound();

  const { error } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .delete()
    .eq('user_email', user.email)
    .eq('id', id);
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return new Response(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
}
