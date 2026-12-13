import { NextRequest } from 'next/server';
import { authorizeAppAdmin } from '../../../../../libs/app-admin';
import { createAdminClient } from '../../../../../libs/supabase-server';

export const runtime = 'nodejs';

const USERS_PER_PAGE = 1000;

export async function GET(request: NextRequest) {
  const { error } = await authorizeAppAdmin(request);
  if (error) return error;

  const admin = createAdminClient();
  const [
    { data: homes },
    { data: members },
    { data: admins },
    {
      data: { users },
    },
  ] = await Promise.all([
    admin
      .from('homes')
      .select('id, name, user_id, created_at')
      .order('created_at', { ascending: false }),
    admin.from('home_members').select('home_id, user_id, status'),
    admin.from('app_admins').select('user_id'),
    admin.auth.admin.listUsers({ perPage: USERS_PER_PAGE }),
  ]);

  // The owner lives in homes.user_id, not home_members, so seed each home's
  // set with the owner before adding accepted members.
  const homeMemberIds = new Map<string, Set<string>>(
    (homes ?? []).map(home => [String(home.id), new Set([home.user_id])]),
  );
  (members ?? []).forEach(({ home_id, user_id, status }) => {
    if (status === 'accepted' && user_id) {
      homeMemberIds.get(String(home_id))?.add(user_id);
    }
  });
  const adminIds = new Set((admins ?? []).map(({ user_id }) => user_id));

  return Response.json({
    homeCount: homes?.length ?? 0,
    userCount: users.length,
    homes: (homes ?? []).map(home => ({
      ...home,
      memberCount: homeMemberIds.get(String(home.id))?.size ?? 0,
    })),
    users: users
      .map(user => ({
        id: user.id,
        email: user.email ?? '',
        displayName: (user.user_metadata?.display_name as string) ?? '',
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at ?? null,
        isAppAdmin: adminIds.has(user.id),
      }))
      .sort((a, b) => a.email.localeCompare(b.email)),
  });
}
