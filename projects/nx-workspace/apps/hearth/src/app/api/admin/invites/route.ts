import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { authorizeAppAdmin } from '../../../../../libs/app-admin';
import { sendEmail } from '../../../../../libs/send-email';
import { createAdminClient } from '../../../../../libs/supabase-server';

export const runtime = 'nodejs';

// Domain labels exclude `.` so the match stays linear (CodeQL polynomial ReDoS).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export async function GET(request: NextRequest) {
  const { error } = await authorizeAppAdmin(request);
  if (error) return error;

  const { data } = await createAdminClient()
    .from('home_creation_invites')
    .select('id, email, created_at, used_at')
    .order('created_at', { ascending: false });
  return Response.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const { user, error } = await authorizeAppAdmin(request);
  if (error) return error;

  const { email } = await request.json();
  const normalizedEmail = String(email ?? '')
    .trim()
    .toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return Response.json(
      { error: 'A valid email is required' },
      { status: HTTP_STATUS_CODES.BAD_REQUEST },
    );
  }

  // Re-inviting an address re-arms its single use.
  const { error: upsertError } = await createAdminClient()
    .from('home_creation_invites')
    .upsert(
      {
        email: normalizedEmail,
        invited_by: user.id,
        created_at: new Date().toISOString(),
        used_at: null,
      },
      { onConflict: 'email' },
    );
  if (upsertError) {
    return Response.json(
      { error: upsertError.message },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }

  try {
    await sendEmail(
      normalizedEmail,
      `You've been invited to Hearth`,
      `<p>Hi,</p>
<p>${user.email} invited you to set up your own home in Hearth.</p>
<p><a href="${request.nextUrl.origin}/auth/callback">Click here to sign in and create your home</a></p>`,
    );
  } catch (e) {
    return Response.json(
      { error: (e as Error).message },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }

  return Response.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const { error } = await authorizeAppAdmin(request);
  if (error) return error;

  const { inviteId } = await request.json();
  const { error: deleteError } = await createAdminClient()
    .from('home_creation_invites')
    .delete()
    .eq('id', inviteId)
    .is('used_at', null);
  if (deleteError) {
    return Response.json(
      { error: deleteError.message },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }
  return Response.json({ success: true });
}
