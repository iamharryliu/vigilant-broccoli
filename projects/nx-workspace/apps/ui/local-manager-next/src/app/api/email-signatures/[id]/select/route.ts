import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getRequestUser } from '../../../../../../libs/server-auth';
import { supabaseAdmin } from '../../../../../lib/supabase-admin';
import {
  findUserSignature,
  gmailErrorResponse,
  jsonError,
  notFound,
  pushSignatureToGmail,
  unauthorized,
} from '../../email-signatures.server';

export const runtime = 'nodejs';

const SELECT_SIGNATURE_FUNCTION = 'select_email_signature';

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

  const { error } = await supabaseAdmin.rpc(SELECT_SIGNATURE_FUNCTION, {
    p_user_email: user.email,
    p_id: id,
  });
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json({ selectedId: id });
}
