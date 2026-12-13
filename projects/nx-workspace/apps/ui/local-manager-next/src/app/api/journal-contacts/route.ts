import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { readJournalContacts } from '@vigilant-broccoli/common-node';
import { getUserEmail } from '../../../../libs/server-auth';

export const runtime = 'nodejs';
// Read per request (the service caches briefly) so a journal edit shows up without a redeploy.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await getUserEmail(request)))
    return Response.json(
      { error: 'Unauthorized' },
      { status: HTTP_STATUS_CODES.UNAUTHORIZED },
    );
  return Response.json({ contacts: await readJournalContacts() });
}
