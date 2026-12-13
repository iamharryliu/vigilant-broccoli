import { NextRequest } from 'next/server';
import { handleWordRequest } from '@vigilant-broccoli/react-lib-language-learning/server';
import { proxyToExpress } from '../../../../lib/vb-express';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleWordRequest(request, proxyToExpress);
}
