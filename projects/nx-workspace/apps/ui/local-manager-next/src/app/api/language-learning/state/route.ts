import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  handleStateRequest,
  type LanguageLearningStateStore,
} from '@vigilant-broccoli/react-lib-language-learning/server';
import { getUserEmail } from '../../../../../libs/server-auth';
import { supabaseAdmin } from '../../../../lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Same row as mobile-manager-next's /api/language-learning/state.
const STATE_STORE: LanguageLearningStateStore = {
  client: supabaseAdmin,
  table: 'language_learning_state',
  match: { id: 'singleton' },
};

export async function POST(request: NextRequest) {
  const userEmail = await getUserEmail(request);
  if (!userEmail)
    return Response.json(
      { error: 'Unauthorized' },
      { status: HTTP_STATUS_CODES.UNAUTHORIZED },
    );
  return handleStateRequest(STATE_STORE, request);
}
