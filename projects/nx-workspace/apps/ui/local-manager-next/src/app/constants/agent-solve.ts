import type { FeedbackTicket } from './feedback-tickets';
import { TODO_DISPATCH_MODELS } from './todo';

// Mirrors the dispatch entry points in docs/agent-support.md; the order is the
// dialog's radio order.
export const AGENT_SOLVE_OPTION = {
  GITHUB_ACTIONS: 'github-actions',
  LOCAL_DOCKER: 'local-docker',
  CODE_SERVER_VM: 'code-server-vm',
  LOCAL_TMUX: 'local-tmux',
} as const;

export type AgentSolveOption =
  (typeof AGENT_SOLVE_OPTION)[keyof typeof AGENT_SOLVE_OPTION];

export const AGENT_SOLVE_OPTIONS = Object.values(
  AGENT_SOLVE_OPTION,
) as AgentSolveOption[];

export const AGENT_SOLVE_OPTION_DETAILS: Record<
  AgentSolveOption,
  { label: string; description: string }
> = {
  [AGENT_SOLVE_OPTION.GITHUB_ACTIONS]: {
    label: 'GitHub Actions',
    description:
      'Dispatches manual-agentic-pr-create.yml; a sandboxed agent on a GitHub runner opens the PR.',
  },
  [AGENT_SOLVE_OPTION.LOCAL_DOCKER]: {
    label: 'Local Docker sandbox',
    description:
      'Runs pnpm agentic-pr-create in the background in a firewalled Docker sandbox on this machine.',
  },
  [AGENT_SOLVE_OPTION.CODE_SERVER_VM]: {
    label: 'Code-server VM',
    description:
      'Starts a detached tmux solve in the code-server container over SSH, with Vault tokens.',
  },
  [AGENT_SOLVE_OPTION.LOCAL_TMUX]: {
    label: 'Local Claude tmux session',
    description:
      'Starts Claude in tmux on a fresh worktree off origin/main, unsandboxed on this host.',
  },
};

export const AGENT_SOLVE_VM_AGENT = {
  CODEX: 'codex',
  CLAUDE: 'claude',
} as const;

export type AgentSolveVmAgent =
  (typeof AGENT_SOLVE_VM_AGENT)[keyof typeof AGENT_SOLVE_VM_AGENT];

export const AGENT_SOLVE_VM_AGENTS = Object.values(
  AGENT_SOLVE_VM_AGENT,
) as AgentSolveVmAgent[];

export const AGENT_SOLVE_VM_AGENT_LABELS: Record<string, string> = {
  [AGENT_SOLVE_VM_AGENT.CODEX]: 'Codex',
  [AGENT_SOLVE_VM_AGENT.CLAUDE]: 'Claude',
};

export const AGENT_SOLVE_MODELS = TODO_DISPATCH_MODELS;
export const AGENT_SOLVE_DEFAULT_MODEL = 'sonnet';

// Only URLs of this shape are stored or rendered as links: pr_url is written by
// the owner or parsed from runner output, never taken from ticket text.
export const GITHUB_PR_URL_RE =
  /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/;

export const isGithubPrUrl = (value: unknown): value is string =>
  typeof value === 'string' && GITHUB_PR_URL_RE.test(value);

export type AgentSolveAvailability = {
  option: AgentSolveOption;
  available: boolean;
  reason?: string;
};

// The browser sends only these; the server loads the ticket and builds the prompt.
export type AgentSolveRequest = {
  option: AgentSolveOption;
  model?: string;
  vmAgent?: AgentSolveVmAgent;
  acknowledgeUnsandboxed?: boolean;
};

export type AgentSolveResponse = {
  ticket: FeedbackTicket;
  agentRunId: string | null;
};

export type AgentSolveRefreshResponse = {
  ticket: FeedbackTicket;
  prState: string | null;
};

// A GitHub Actions run's agent_run_id is its numeric database id.
export const ACTIONS_RUN_ID_RE = /^\d+$/;
