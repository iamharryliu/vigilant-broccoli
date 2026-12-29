import { NextRequest } from 'next/server';
import { handleSentenceRequest } from '@vigilant-broccoli/react-lib-language-learning/server';
import { proxyToExpress } from '../../../../lib/vb-express';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleSentenceRequest(request, proxyToExpress);
}
