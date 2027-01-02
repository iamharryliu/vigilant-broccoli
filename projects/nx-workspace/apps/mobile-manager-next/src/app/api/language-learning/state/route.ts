import { NextRequest, NextResponse } from 'next/server';
import {
  handleStateRequest,
  type LanguageLearningStateStore,
} from '@vigilant-broccoli/react-lib-language-learning/server';
import { requireAuth } from '../../../../../libs/api-auth';
import { supabaseAdmin } from '../../../../../libs/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Same row as local-manager-next's /api/language-learning/state.
const STATE_STORE: LanguageLearningStateStore = {
  client: supabaseAdmin,
  table: 'language_learning_state',
  match: { id: 'singleton' },
};

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  return handleStateRequest(STATE_STORE, request);
}
