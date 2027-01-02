import { NextRequest } from 'next/server';
import { User } from '@supabase/supabase-js';
import {
  createServerClient,
  createAdminClient,
  getBearerToken,
} from '../../../../../../libs/supabase-server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { sendEmail } from '../../../../../../libs/send-email';
import { MEMBER_ORIGIN } from '../../../../../lib/types';
import { EMAIL_PATTERN, normalizeEmail } from '../../../../../lib/email';

const MEMBER_COLUMNS = 'id, email, status, origin, role, created_at, user_id';

const jsonError = (error: string, status: number) =>
  Response.json({ error }, { status });

async function isHomeAdmin(homeId: string, userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('home_members')
    .select('role')
    .eq('home_id', homeId)
    .eq('user_id', userId)
    .eq('status', 'accepted')
    .maybeSingle();
  return data?.role === 'HOME_ADMIN';
}

// The owner lookup below reads through the service-role client (bypasses RLS),
// so the route must gate on home membership itself — otherwise anyone could
// walk the sequential home ids and harvest each owner's email. Checked with the
// admin client because is_home_owner()/is_home_member() only resolve inside RLS.
async function isHomeMemberOrOwner(
  homeId: string,
  userId: string,
): Promise<boolean> {
  const admin = createAdminClient();
  const [{ data: ownedHome }, { data: membership }] = await Promise.all([
    admin
      .from('homes')
      .select('id')
      .eq('id', homeId)
      .eq('user_id', userId)
      .maybeSingle(),
    admin
      .from('home_members')
      .select('id')
      .eq('home_id', homeId)
      .eq('user_id', userId)
      .eq('status', 'accepted')
      .maybeSingle(),
  ]);
  return Boolean(ownedHome || membership);
}

const ACCEPTED_STATUS = 'accepted';

// Display names live in auth user metadata, readable only with the admin client.
const getAuthUser = async (userId: string) =>
  (await createAdminClient().auth.admin.getUserById(userId)).data?.user ?? null;

const getDisplayName = (user: User | null): string | null =>
  user?.user_metadata?.display_name ?? null;

// Pending invites have no user yet and keep a null display_name.
const withDisplayNames = (
  members: { status: string; user_id: string | null }[],
) =>
  Promise.all(
    members.map(async member => ({
      ...member,
      display_name:
        member.status === ACCEPTED_STATUS && member.user_id
          ? getDisplayName(await getAuthUser(member.user_id))
          : null,
    })),
  );

const getOwnerEntry = async (home: { user_id: string; created_at: string }) => {
  const ownerUser = await getAuthUser(home.user_id);
  if (!ownerUser) return null;
  return {
    id: `owner-${home.user_id}`,
    email: ownerUser.email ?? '',
    status: ACCEPTED_STATUS,
    role: 'HOME_OWNER',
    created_at: home.created_at,
    user_id: home.user_id,
    display_name: getDisplayName(ownerUser),
  };
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const token = getBearerToken(request);
  const supabase = createServerClient(token);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json(
      { error: 'Unauthorized' },
      { status: HTTP_STATUS_CODES.UNAUTHORIZED },
    );
  }
  if (!(await isHomeMemberOrOwner(id, user.id))) {
    return Response.json(
      { error: 'Forbidden' },
      { status: HTTP_STATUS_CODES.FORBIDDEN },
    );
  }
  const admin = createAdminClient();

  const [{ data: home }, { data: members, error }] = await Promise.all([
    admin
      .from('homes')
      .select('user_id, created_at')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('home_members')
      .select(MEMBER_COLUMNS)
      .eq('home_id', id)
      .order('created_at', { ascending: true }),
  ]);

  if (error) {
    return Response.json(
      { error: error.message },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }

  const [ownerEntry, membersWithNames] = await Promise.all([
    home?.user_id ? getOwnerEntry(home) : null,
    withDisplayNames(members ?? []),
  ]);

  const list = ownerEntry
    ? [ownerEntry, ...membersWithNames]
    : membersWithNames;
  return Response.json(list);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { email, accessToken } = await request.json();
  const supabase = createServerClient(accessToken);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return jsonError(
      'A valid email is required',
      HTTP_STATUS_CODES.BAD_REQUEST,
    );
  }

  const canManage = user && (await isHomeAdmin(id, user.id));
  const writeClient = canManage ? createAdminClient() : supabase;

  // The upsert would keep an accepted row as is yet still email an invite.
  const { data: existing } = await writeClient
    .from('home_members')
    .select('status')
    .eq('home_id', id)
    .eq('email', normalizedEmail)
    .maybeSingle();
  if (existing?.status === ACCEPTED_STATUS) {
    return jsonError('Already a member', HTTP_STATUS_CODES.CONFLICT);
  }

  const { data: member, error: insertError } = await writeClient
    .from('home_members')
    .upsert(
      {
        home_id: Number(id),
        email: normalizedEmail,
        // An explicit invite supersedes a pending join request from the same email.
        origin: MEMBER_ORIGIN.INVITED,
        invited_by: user?.id,
        invited_by_email: user?.email,
      },
      { onConflict: 'home_id,email' },
    )
    .select(MEMBER_COLUMNS)
    .single();

  if (insertError) {
    return jsonError(
      insertError.message,
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }

  // The row stands either way, so a failed email is reported, not an error.
  const emailSent = await sendEmail(
    normalizedEmail,
    `You've been invited to a home`,
    `<p>Hi,</p>
<p>You've been invited to join a home by ${user?.email}.</p>
<p><a href="${request.nextUrl.origin}/auth/callback">Click here to accept the invite</a></p>`,
  ).then(
    () => true,
    () => false,
  );

  return Response.json({ member, emailSent });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { memberId, role, accessToken } = await request.json();
  const userClient = createServerClient(accessToken);
  const {
    data: { user },
  } = await userClient.auth.getUser();
  const canManage = user && (await isHomeAdmin(id, user.id));
  const client = canManage ? createAdminClient() : userClient;

  const { data, error } = await client
    .from('home_members')
    .update({ role })
    .eq('id', memberId)
    .eq('home_id', id)
    .select('id');

  if (error) {
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
  // RLS filters rows the caller cannot manage without raising an error.
  if (!data?.length) {
    return jsonError('Member not found', HTTP_STATUS_CODES.INVALID_PATH);
  }

  return Response.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { memberId, accessToken } = await request.json();
  const userClient = createServerClient(accessToken);
  const {
    data: { user },
  } = await userClient.auth.getUser();
  const canManage = user && (await isHomeAdmin(id, user.id));
  const client = canManage ? createAdminClient() : userClient;

  const { data, error } = await client
    .from('home_members')
    .delete()
    .eq('id', memberId)
    .eq('home_id', id)
    .select('id');

  if (error) {
    return jsonError(error.message, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
  if (!data?.length) {
    return jsonError('Member not found', HTTP_STATUS_CODES.INVALID_PATH);
  }

  return Response.json({ success: true });
}
