import { NextRequest } from 'next/server';
import { isOwnerEmail } from '../../../../../libs/auth-policy';
import { getUserEmail } from '../../../../../libs/server-auth';
import { getAgentSolveAvailability } from '../_lib/agent-solve-runners';
import { forbidden, unauthorized } from '../feedback-tickets.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  if (!isOwnerEmail(userEmail)) return forbidden();
  return Response.json({ options: await getAgentSolveAvailability(request) });
}
