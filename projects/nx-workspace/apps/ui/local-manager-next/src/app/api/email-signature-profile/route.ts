import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { EMPTY_SIGNATURE_PROFILE } from '@vigilant-broccoli/react-lib-email-signature/render';
import { getRequestUser } from '../../../../libs/server-auth';
import { supabaseAdmin } from '../../../lib/supabase-admin';
import {
  EMAIL_SIGNATURE_COLUMNS,
  EMAIL_SIGNATURE_PROFILES_TABLE,
  EMAIL_SIGNATURES_TABLE,
  findUserProfile,
  gmailErrorResponse,
  jsonError,
  pickProfile,
  pushSignatureToGmail,
  unauthorized,
} from '../email-signatures/email-signatures.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return unauthorized();
  try {
    return Response.json({ profile: await findUserProfile(user.email) });
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : 'Failed to load profile',
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }
}

export async function PUT(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return unauthorized();

  const profile = pickProfile(await request.json(), EMPTY_SIGNATURE_PROFILE);

  // Push the selected signature first so a failed push leaves the stored
  // details matching what Gmail shows.
  const { data: selected, error: selectedError } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .select(EMAIL_SIGNATURE_COLUMNS)
    .eq('user_email', user.email)
    .eq('is_selected', true)
    .maybeSingle();
  if (selectedError)
    return jsonError(
      selectedError.message,
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
    );

  let pushed = false;
  if (selected) {
    try {
      await pushSignatureToGmail(request, user, selected.template, profile);
      pushed = true;
    } catch (error) {
      return gmailErrorResponse(error);
    }
  }

  const { error } = await supabaseAdmin
    .from(EMAIL_SIGNATURE_PROFILES_TABLE)
    .upsert({
      user_email: user.email,
      profile,
      updated_at: new Date().toISOString(),
    });
  if (error)
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  return Response.json({ profile, pushed });
}
