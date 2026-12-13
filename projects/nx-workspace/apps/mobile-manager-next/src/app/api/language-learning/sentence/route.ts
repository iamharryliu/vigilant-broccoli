import { NextRequest, NextResponse } from 'next/server';
import { handleSentenceRequest } from '@vigilant-broccoli/react-lib-language-learning/server';
import { proxyToExpress } from '../../../utils/express.utils';
import { requireAuth } from '../../../../../libs/api-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  return handleSentenceRequest(request, proxyToExpress);
}
