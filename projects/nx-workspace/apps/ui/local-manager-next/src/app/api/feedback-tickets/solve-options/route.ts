import { NextRequest } from 'next/server';
import { getUserEmail } from '../../../../../libs/server-auth';
import { getAgentSolveAvailability } from '../_lib/agent-solve-runners';
import { unauthorized } from '../feedback-tickets.server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  return Response.json({ options: await getAgentSolveAvailability(request) });
}
