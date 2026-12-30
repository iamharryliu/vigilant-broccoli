import { NextRequest } from 'next/server';
import {
  FEEDBACK_STATUS,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { isOwnerEmail } from '../../../../../libs/auth-policy';
import { getUserEmail } from '../../../../../libs/server-auth';
import { isGithubPrUrl } from '../../../constants/agent-solve';
import {
  deleteFeedbackTicket,
  forbidden,
  jsonError,
  unauthorized,
  updateFeedbackTicket,
} from '../feedback-tickets.server';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

const STATUSES = Object.values(FEEDBACK_STATUS) as string[];

// Body `{ status }` or `{ prUrl }` (no longer sent by the page; Refresh stores
// the PR).
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  if (!isOwnerEmail(userEmail)) return forbidden();
  const { id } = await params;

  const { status, prUrl } = (await request.json().catch(() => ({}))) as {
    status?: string;
    prUrl?: string;
  };
  if (prUrl !== undefined) {
    if (!isGithubPrUrl(prUrl))
      return jsonError(
        'prUrl must be a https://github.com/<owner>/<repo>/pull/<number> URL',
        HTTP_STATUS_CODES.BAD_REQUEST,
      );
    const { ticket, response } = await updateFeedbackTicket(id, {
      pr_url: prUrl,
    });
    return response ?? Response.json({ ticket });
  }
  if (!status || !STATUSES.includes(status))
    return jsonError(
      `status must be one of ${STATUSES.join(', ')}`,
      HTTP_STATUS_CODES.BAD_REQUEST,
    );

  const { ticket, response } = await updateFeedbackTicket(id, { status });
  return response ?? Response.json({ ticket });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  if (!isOwnerEmail(userEmail)) return forbidden();
  const { id } = await params;

  const { ticket, response } = await deleteFeedbackTicket(id);
  return response ?? Response.json({ ticket });
}
