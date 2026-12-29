import { NextRequest } from 'next/server';
import {
  FEEDBACK_STATUS,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { isOwnerEmail } from '../../../../../../libs/auth-policy';
import { getUserEmail } from '../../../../../../libs/server-auth';
import {
  AGENT_SOLVE_DEFAULT_MODEL,
  AGENT_SOLVE_MODELS,
  AGENT_SOLVE_OPTION,
  AGENT_SOLVE_OPTIONS,
  AGENT_SOLVE_VM_AGENT,
  AGENT_SOLVE_VM_AGENTS,
  AgentSolveOption,
  AgentSolveRequest,
} from '../../../../constants/agent-solve';
import { buildAgentSolvePrompt } from '../../_lib/agent-solve-prompt';
import {
  agentSolveErrorMessage,
  getOptionUnavailableReason,
  startAgentSolve,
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

// The only way a ticket reaches an agent: the signed-in owner clicking Start.
// The body carries the option and model only; the prompt is built here from
// the stored ticket, never accepted from the browser.
const invalidRequestReason = ({
  option,
  model,
  vmAgent,
  acknowledgeUnsandboxed,
}: Partial<AgentSolveRequest>): string | null => {
  if (!option || !AGENT_SOLVE_OPTIONS.includes(option))
    return `option must be one of ${AGENT_SOLVE_OPTIONS.join(', ')}`;
  if (model !== undefined && !AGENT_SOLVE_MODELS.includes(model))
    return `model must be one of ${AGENT_SOLVE_MODELS.join(', ')}`;
  if (vmAgent !== undefined && !AGENT_SOLVE_VM_AGENTS.includes(vmAgent))
    return `vmAgent must be one of ${AGENT_SOLVE_VM_AGENTS.join(', ')}`;
  if (
    option === AGENT_SOLVE_OPTION.LOCAL_TMUX &&
    acknowledgeUnsandboxed !== true
  )
    return 'The local tmux session runs unsandboxed; confirm it in the dialog first.';
  return null;
};

export async function POST(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) return unauthorized();
  if (!isOwnerEmail(userEmail)) return forbidden();
  const { id } = await params;

  const body = (await request
    .json()
    .catch(() => ({}))) as Partial<AgentSolveRequest>;
  const invalid = invalidRequestReason(body);
  if (invalid) return jsonError(invalid, HTTP_STATUS_CODES.BAD_REQUEST);
  const { model, vmAgent } = body;
  const option = body.option as AgentSolveOption;

  const unavailable = await getOptionUnavailableReason(option, request);
  if (unavailable) return jsonError(unavailable, HTTP_STATUS_CODES.FORBIDDEN);

  const loaded = await loadFeedbackTicket(id);
  if (loaded.response) return loaded.response;

  let agentRunId: string | null;
  try {
    agentRunId = await startAgentSolve({
      option,
      ticket: loaded.ticket,
      prompt: buildAgentSolvePrompt(loaded.ticket),
      model: model ?? AGENT_SOLVE_DEFAULT_MODEL,
      vmAgent: vmAgent ?? AGENT_SOLVE_VM_AGENT.CODEX,
    });
  } catch (error) {
    return jsonError(
      `Failed to start the solve: ${agentSolveErrorMessage(error)}`,
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }

  const { ticket, response } = await updateFeedbackTicket(id, {
    status: FEEDBACK_STATUS.IN_PROGRESS,
    solve_option: option,
    // Cleared when the Actions run was not found, so a previous run's id is
    // never paired with this option.
    agent_run_id: agentRunId,
  });
  return response ?? Response.json({ ticket, agentRunId });
}
