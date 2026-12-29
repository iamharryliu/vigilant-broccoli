import { NextRequest } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { isOwnerEmail } from '../../../../../../libs/auth-policy';
import { getUserEmail } from '../../../../../../libs/server-auth';
import {
  agentSolveErrorMessage,
  findAgentSolvePr,
  getOptionUnavailableReason,
  getPrState,
  solveOptionOfTicket,
} from '../../_lib/agent-solve-runners';
import {
  forbidden,
  jsonError,
  loadFeedbackTicket,
  unauthorized,
  updateFeedbackTicket,
} from '../../feedback-tickets.server';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

// Looks up the PR a started run opened and stores it as pr_url; returns the
// PR's GitHub state alongside the ticket.
export async function POST(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  if (!isOwnerEmail(userEmail)) return forbidden();
  const { id } = await params;

  const loaded = await loadFeedbackTicket(id);
  if (loaded.response) return loaded.response;
  let ticket = loaded.ticket;

  if (!ticket.prUrl) {
    if (!ticket.agentRunId)
      return jsonError(
        'This ticket has no agent run to refresh.',
        HTTP_STATUS_CODES.BAD_REQUEST,
      );
    const option = solveOptionOfTicket({
      solveOption: ticket.solveOption,
      agentRunId: ticket.agentRunId,
    });
    const unavailable = await getOptionUnavailableReason(option, request);
    if (unavailable) return jsonError(unavailable, HTTP_STATUS_CODES.FORBIDDEN);
    let prUrl: string | null;
    try {
      prUrl = await findAgentSolvePr(ticket.agentRunId, option);
    } catch (error) {
      return jsonError(
        `Failed to look up the PR: ${agentSolveErrorMessage(error)}`,
        HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
      );
    }
    if (prUrl) {
      const updated = await updateFeedbackTicket(id, { pr_url: prUrl });
      if (updated.response) return updated.response;
      ticket = updated.ticket;
    }
  }

  // The state is a convenience; a missing or signed-out gh must not hide the
  // stored PR link.
  const prState = ticket.prUrl
    ? await getPrState(ticket.prUrl).catch(() => null)
    : null;
  return Response.json({ ticket, prState });
}
