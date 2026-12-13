import { NextRequest, NextResponse } from 'next/server';
import { readJournalContacts } from '@vigilant-broccoli/common-node';
import { requireAuth } from '../../../../libs/api-auth';

export const runtime = 'nodejs';
// Read per request (the service caches briefly) so a journal edit shows up without a redeploy.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const response = NextResponse.json({ contacts: await readJournalContacts() });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
