import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  hasHomeCreationInvite,
  isAppAdmin,
} from '../../../../../libs/app-admin';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../libs/supabase-server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const {
    data: { user },
  } = await createServerClient(getBearerToken(request)).auth.getUser();
  if (!user) {
    return Response.json(
      { error: 'Unauthorized' },
      { status: HTTP_STATUS_CODES.UNAUTHORIZED },
    );
  }
  const isAdmin = await isAppAdmin(user.id);
  return Response.json({
    isAdmin,
    canCreateHome: isAdmin || (await hasHomeCreationInvite(user.email)),
  });
}
