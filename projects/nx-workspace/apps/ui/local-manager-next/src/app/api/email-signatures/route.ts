import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getUserEmail } from '../../../../libs/server-auth';
import { supabaseAdmin } from '../../../lib/supabase-admin';
import type { EmailSignatureInput } from '../../constants/email-signatures';
import {
  EMAIL_SIGNATURE_COLUMNS,
  EMAIL_SIGNATURES_TABLE,
  jsonError,
  missingFields,
  toEmailSignature,
  unauthorized,
} from './email-signatures.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();

  const { data, error } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .select(EMAIL_SIGNATURE_COLUMNS)
    .eq('user_email', userEmail)
    .order('created_at', { ascending: true });
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json({ signatures: data.map(toEmailSignature) });
}

export async function POST(request: NextRequest) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();

  const { label, template } = (await request.json()) as EmailSignatureInput;
  if (!label?.trim() || !template?.trim()) return missingFields();

  const { data, error } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .insert({ user_email: userEmail, label, template })
    .select(EMAIL_SIGNATURE_COLUMNS)
    .single();
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json(toEmailSignature(data), {
    status: HTTP_STATUS_CODES.CREATED,
  });
}
