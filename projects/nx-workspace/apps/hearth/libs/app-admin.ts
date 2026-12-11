import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  createAdminClient,
  createServerClient,
  getBearerToken,
} from './supabase-server';

export const isAppAdmin = async (userId: string) => {
  const { data } = await createAdminClient()
    .from('app_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  return Boolean(data);
};

export const hasHomeCreationInvite = async (email: string | undefined) => {
  if (!email) return false;
  const { data } = await createAdminClient()
    .from('home_creation_invites')
    .select('id')
    .ilike('email', email)
    .is('used_at', null)
    .maybeSingle();
  return Boolean(data);
};

export const authorizeAppAdmin = async (request: NextRequest) => {
  const {
    data: { user },
  } = await createServerClient(getBearerToken(request)).auth.getUser();
  if (!user) {
    return {
      error: Response.json(
        { error: 'Unauthorized' },
        { status: HTTP_STATUS_CODES.UNAUTHORIZED },
      ),
    };
  }
  if (!(await isAppAdmin(user.id))) {
    return {
      error: Response.json(
        { error: 'Forbidden' },
        { status: HTTP_STATUS_CODES.FORBIDDEN },
      ),
    };
  }
  return { user };
};
