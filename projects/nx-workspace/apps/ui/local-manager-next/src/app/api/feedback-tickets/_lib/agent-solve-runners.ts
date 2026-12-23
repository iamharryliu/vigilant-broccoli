import { execFile, spawn } from 'child_process';
import { once } from 'events';
import { closeSync, existsSync, openSync } from 'fs';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import { FEEDBACK_TYPE } from '@vigilant-broccoli/common-js';
import { FileSystemUtils } from '@vigilant-broccoli/common-node';
import { VB_REPO_PATH } from '@harry/private';
import {
  DEMO_DISABLED_MESSAGE,
  IS_DEMO,
} from '../../../../../libs/demo/demo-mode';
import {
  ACTIONS_RUN_ID_RE,
  AGENT_SOLVE_OPTION,
  AGENT_SOLVE_OPTIONS,
  AGENT_SOLVE_VM_AGENT,
  AgentSolveAvailability,
  AgentSolveOption,
  AgentSolveVmAgent,
  isGithubPrUrl,
} from '../../../constants/agent-solve';
import type { FeedbackTicket } from '../../../constants/feedback-tickets';
import {
  dispatchAgenticPrCreate,
  MANUAL_AGENTIC_PR_CREATE_WORKFLOW,
  TODO_REPO,
} from '../../todo/_lib/todo-dispatch';

// Every process here gets an argument array, never a shell string built from
// ticket text: the prompt only ever travels as one argv entry or a file.
const execFileAsync = promisify(execFile);

const REPO_ROOT = path.dirname(
  FileSystemUtils.expandHomePath(VB_REPO_PATH.TODO),
);
const SOLVE_SCRIPT = path.join(
  REPO_ROOT,
  'infrastructure/agent-sandbox/solve-todo.sh',
);
const OCI_SSH_SCRIPT = path.join(REPO_ROOT, 'scripts/shell/oci-ssh.sh');
const WORKTREES_DIR = path.join(REPO_ROOT, '.claude/worktrees');
const VM_SSH_OUTPUT = 'oci_code_server_ssh_host';
// The local runners and skills keep their logs and prompt files under /tmp.
const TMP_DIR = '/tmp';
const DOCKER_LOG_PREFIX = 'vb-ticket-solve-';
const TMUX_SESSION_PREFIX = 'vb-pr-';
const TICKET_SLUG_PREFIX = 'feedback-';
const COMMAND_TIMEOUT_MS = 60_000;
const VM_LAUNCH_TIMEOUT_MS = 5 * 60_000;
const MAX_BUFFER_BYTES = 64 * 1024 * 1024;
const ACTIONS_RUN_POLL_ATTEMPTS = 8;
const ACTIONS_RUN_POLL_INTERVAL_MS = 2500;
// gh's createdAt and this host's clock can disagree a little.
const ACTIONS_RUN_CLOCK_SKEW_MS = 60_000;

const PR_URL_LINE_RE = /^PR_URL::(\S+)$/m;
const LOG_PR_URL_RE = /PR_URL::(https:\/\/github\.com\/\S+\/pull\/\d+)/;
const VM_RUN_LOG_RE = /\/config\/agentic-runs\/([\w.-]+)\/run\.log/;
const DOCKER_LOG_RE = new RegExp(
  `^${TMP_DIR}/${DOCKER_LOG_PREFIX}[\\w-]+\\.log$`,
);
const TMUX_SESSION_RE = new RegExp(
  `^${TMUX_SESSION_PREFIX}(${TICKET_SLUG_PREFIX}[a-z0-9-]+)$`,
);
const VM_RUN_RE = /^[\w.-]+$/;

const LOCAL_HOSTNAMES = [
  '127.0.0.1',
  'localhost',
  'manager.vigilant-broccoli.internal',
];

const REASON = {
  DEMO: DEMO_DISABLED_MESSAGE,
  NOT_LOCAL:
    'Runs only when the app is served on the owner’s machine (127.0.0.1, localhost or manager.vigilant-broccoli.internal).',
  NO_CHECKOUT: `Needs the vigilant-broccoli checkout at ${REPO_ROOT} on this machine.`,
  missing: (commands: string[]) =>
    `${commands.map(command => `\`${command}\``).join(', ')} not found on the server’s PATH.`,
};

const REQUIRED_COMMANDS: Record<AgentSolveOption, string[]> = {
  [AGENT_SOLVE_OPTION.GITHUB_ACTIONS]: ['gh'],
  [AGENT_SOLVE_OPTION.LOCAL_DOCKER]: ['pnpm', 'docker'],
  [AGENT_SOLVE_OPTION.CODE_SERVER_VM]: [
    'pnpm',
    'ssh',
    'vault',
    'terraform',
    'jq',
  ],
  [AGENT_SOLVE_OPTION.LOCAL_TMUX]: ['git', 'tmux', 'claude', 'gh'],
};

// GitHub Actions only needs `gh`; the others spawn processes in the local
// checkout, so they need the app to run on the owner's machine.
const NEEDS_LOCAL_CHECKOUT: AgentSolveOption[] = [
  AGENT_SOLVE_OPTION.LOCAL_DOCKER,
  AGENT_SOLVE_OPTION.CODE_SERVER_VM,
  AGENT_SOLVE_OPTION.LOCAL_TMUX,
];

const isCommandAvailable = (command: string) =>
  execFileAsync('which', [command], { timeout: COMMAND_TIMEOUT_MS }).then(
    () => true,
    () => false,
  );

const isLocalRequest = (request: Request) => {
  const host = request.headers.get('host') ?? '';
  return URL.canParse(`http://${host}`)
    ? LOCAL_HOSTNAMES.includes(new URL(`http://${host}`).hostname)
    : false;
};

export const getOptionUnavailableReason = async (
  option: AgentSolveOption,
  request: Request,
): Promise<string | undefined> => {
  if (IS_DEMO) return REASON.DEMO;
  if (NEEDS_LOCAL_CHECKOUT.includes(option)) {
    if (!isLocalRequest(request)) return REASON.NOT_LOCAL;
    if (!existsSync(SOLVE_SCRIPT)) return REASON.NO_CHECKOUT;
  }
  const commands = REQUIRED_COMMANDS[option];
  const available = await Promise.all(commands.map(isCommandAvailable));
  const missing = commands.filter((_, index) => !available[index]);
  return missing.length ? REASON.missing(missing) : undefined;
};

export const getAgentSolveAvailability = (
  request: Request,
): Promise<AgentSolveAvailability[]> =>
  Promise.all(
    AGENT_SOLVE_OPTIONS.map(async option => {
      const reason = await getOptionUnavailableReason(option, request);
      return { option, available: !reason, ...(reason ? { reason } : {}) };
    }),
  );

const runIdSuffix = (ticket: FeedbackTicket) =>
  `${ticket.id.slice(0, 8).toLowerCase()}-${Date.now().toString(36)}`;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Like the gh-create-pr skill: the dispatched run is the latest
// manual-agentic-pr-create run, once one created after the dispatch is listed.
const findLatestActionsRun = async (
  dispatchedAt: number,
): Promise<string | null> => {
  for (let attempt = 0; attempt < ACTIONS_RUN_POLL_ATTEMPTS; attempt++) {
    await sleep(ACTIONS_RUN_POLL_INTERVAL_MS);
    const { stdout } = await execFileAsync(
      'gh',
      [
        'run',
        'list',
        '-R',
        TODO_REPO,
        '--workflow',
        MANUAL_AGENTIC_PR_CREATE_WORKFLOW,
        '--limit',
        '1',
        '--json',
        'databaseId,createdAt',
      ],
      { timeout: COMMAND_TIMEOUT_MS },
    );
    const [run] = JSON.parse(stdout) as {
      databaseId: number;
      createdAt: string;
    }[];
    if (
      run &&
      Date.parse(run.createdAt) >= dispatchedAt - ACTIONS_RUN_CLOCK_SKEW_MS
    )
      return String(run.databaseId);
  }
  return null;
};

const startGithubActions = async (prompt: string, model: string) => {
  const dispatchedAt = Date.now();
  await dispatchAgenticPrCreate(prompt, model);
  return findLatestActionsRun(dispatchedAt);
};

// solve-todo.sh only detaches Codex dev-sandbox runs, so a Claude run is
// detached here (never --foreground) with its output, including the runner's
// PR_URL:: line, in a log of its own.
const startLocalDocker = async (
  ticket: FeedbackTicket,
  prompt: string,
  model: string,
) => {
  const logPath = path.join(
    TMP_DIR,
    `${DOCKER_LOG_PREFIX}${runIdSuffix(ticket)}.log`,
  );
  const logFd = openSync(logPath, 'a', 0o600);
  const child = spawn(
    'pnpm',
    ['agentic-pr-create', '--model', model, '--prompt', prompt],
    { cwd: REPO_ROOT, detached: true, stdio: ['ignore', logFd, logFd] },
  );
  closeSync(logFd);
  await once(child, 'spawn');
  child.unref();
  return logPath;
};

const startCodeServerVm = async (
  prompt: string,
  model: string,
  vmAgent: AgentSolveVmAgent,
) => {
  const { stdout } = await execFileAsync(
    'pnpm',
    [
      'agentic-pr-create',
      '--vm',
      '--agent',
      vmAgent,
      ...(vmAgent === AGENT_SOLVE_VM_AGENT.CLAUDE ? ['--model', model] : []),
      '--prompt',
      prompt,
    ],
    {
      cwd: REPO_ROOT,
      timeout: VM_LAUNCH_TIMEOUT_MS,
      maxBuffer: MAX_BUFFER_BYTES,
    },
  );
  const run = stdout.match(VM_RUN_LOG_RE)?.[1];
  if (!run)
    throw new Error(
      'The VM launch finished without reporting a run; check pnpm code-server:ssh.',
    );
  return run;
};

const TMUX_TASK_RULES = [
  '',
  'Work only in this worktree and follow its CONTEXT.md files. Implement and verify per the local-create-pr skill, then publish with the ship-pr skill, which this request authorizes.',
].join('\n');

const tmuxBranches = (slug: string) =>
  ['fix', 'feat'].map(commitType => `${commitType}/${slug}`);

// Mirrors the local-create-pr-claude skill. The tmux command line is fixed
// apart from the validated model and a generated file path; the prompt is
// read from the file inside tmux's shell, never interpolated.
const startLocalTmux = async (
  ticket: FeedbackTicket,
  prompt: string,
  model: string,
) => {
  const slug = `${TICKET_SLUG_PREFIX}${runIdSuffix(ticket)}`;
  const [fixBranch, featBranch] = tmuxBranches(slug);
  const branch = ticket.type === FEEDBACK_TYPE.IDEA ? featBranch : fixBranch;
  const worktree = path.join(WORKTREES_DIR, slug);
  const promptFile = path.join(TMP_DIR, `vb-local-pr-${slug}.prompt`);
  const session = `${TMUX_SESSION_PREFIX}${slug}`;
  const options = { timeout: COMMAND_TIMEOUT_MS };

  await execFileAsync(
    'git',
    ['-C', REPO_ROOT, 'fetch', 'origin', 'main'],
    options,
  );
  await execFileAsync(
    'git',
    ['-C', REPO_ROOT, 'worktree', 'add', '-b', branch, worktree, 'origin/main'],
    options,
  );
  await writeFile(promptFile, `${prompt}\n${TMUX_TASK_RULES}`, { mode: 0o600 });
  await execFileAsync(
    'tmux',
    [
      'new-session',
      '-d',
      '-s',
      session,
      '-c',
      worktree,
      `claude --model ${model} --permission-mode auto "$(cat ${promptFile})"`,
    ],
    options,
  );
  return session;
};

export const startAgentSolve = ({
  option,
  ticket,
  prompt,
  model,
  vmAgent,
}: {
  option: AgentSolveOption;
  ticket: FeedbackTicket;
  prompt: string;
  model: string;
  vmAgent: AgentSolveVmAgent;
}): Promise<string | null> => {
  switch (option) {
    case AGENT_SOLVE_OPTION.GITHUB_ACTIONS:
      return startGithubActions(prompt, model);
    case AGENT_SOLVE_OPTION.LOCAL_DOCKER:
      return startLocalDocker(ticket, prompt, model);
    case AGENT_SOLVE_OPTION.CODE_SERVER_VM:
      return startCodeServerVm(prompt, model, vmAgent);
    case AGENT_SOLVE_OPTION.LOCAL_TMUX:
      return startLocalTmux(ticket, prompt, model);
  }
};

// Fallback for tickets started before solve_option was stored: agent_run_id
// holds what each runner reports, and the formats do not overlap (an Actions
// run id, a Docker log path, a tmux session or a VM run name).
export const agentSolveOptionOf = (agentRunId: string): AgentSolveOption => {
  if (ACTIONS_RUN_ID_RE.test(agentRunId))
    return AGENT_SOLVE_OPTION.GITHUB_ACTIONS;
  if (DOCKER_LOG_RE.test(agentRunId)) return AGENT_SOLVE_OPTION.LOCAL_DOCKER;
  if (TMUX_SESSION_RE.test(agentRunId)) return AGENT_SOLVE_OPTION.LOCAL_TMUX;
  return AGENT_SOLVE_OPTION.CODE_SERVER_VM;
};

const prUrlFrom = (text: string, pattern: RegExp) => {
  const url = text.match(pattern)?.[1];
  return isGithubPrUrl(url) ? url : null;
};

const findPrByBranch = async (branch: string) => {
  const { stdout } = await execFileAsync(
    'gh',
    [
      'pr',
      'list',
      '-R',
      TODO_REPO,
      '--head',
      branch,
      '--state',
      'all',
      '--limit',
      '1',
      '--json',
      'url',
    ],
    { timeout: COMMAND_TIMEOUT_MS },
  );
  const [pr] = JSON.parse(stdout) as { url: string }[];
  return isGithubPrUrl(pr?.url) ? pr.url : null;
};

// The run's log carries the runner's PR_URL:: line; gh serves it once the run
// has finished.
const findActionsPr = async (runId: string) => {
  const { stdout } = await execFileAsync(
    'gh',
    ['run', 'view', runId, '-R', TODO_REPO, '--log'],
    { timeout: COMMAND_TIMEOUT_MS, maxBuffer: MAX_BUFFER_BYTES },
  );
  return prUrlFrom(stdout, LOG_PR_URL_RE);
};

const findDockerPr = async (logPath: string) =>
  prUrlFrom(await readFile(logPath, 'utf-8'), PR_URL_LINE_RE);

const findVmPr = async (run: string) => {
  if (!VM_RUN_RE.test(run)) return null;
  const { stdout } = await execFileAsync(
    OCI_SSH_SCRIPT,
    [
      VM_SSH_OUTPUT,
      `sudo docker exec -u abc code-server grep -h '^PR_URL::' /config/agentic-runs/${run}/run.log || true`,
    ],
    { cwd: REPO_ROOT, timeout: COMMAND_TIMEOUT_MS },
  );
  return prUrlFrom(stdout, PR_URL_LINE_RE);
};

const findTmuxPr = async (session: string) => {
  const slug = session.match(TMUX_SESSION_RE)?.[1];
  if (!slug) return null;
  for (const branch of tmuxBranches(slug)) {
    const url = await findPrByBranch(branch);
    if (url) return url;
  }
  return null;
};

export const solveOptionOfTicket = ({
  solveOption,
  agentRunId,
}: Pick<FeedbackTicket, 'solveOption'> & { agentRunId: string }) =>
  solveOption ?? agentSolveOptionOf(agentRunId);

export const findAgentSolvePr = (
  agentRunId: string,
  option: AgentSolveOption,
): Promise<string | null> => {
  switch (option) {
    case AGENT_SOLVE_OPTION.GITHUB_ACTIONS:
      return findActionsPr(agentRunId);
    case AGENT_SOLVE_OPTION.LOCAL_DOCKER:
      return findDockerPr(agentRunId);
    case AGENT_SOLVE_OPTION.CODE_SERVER_VM:
      return findVmPr(agentRunId);
    case AGENT_SOLVE_OPTION.LOCAL_TMUX:
      return findTmuxPr(agentRunId);
  }
};

export const getPrState = async (prUrl: string) => {
  const { stdout } = await execFileAsync(
    'gh',
    ['pr', 'view', prUrl, '--json', 'state', '--jq', '.state'],
    { timeout: COMMAND_TIMEOUT_MS },
  );
  return stdout.trim() || null;
};

const ERROR_TAIL_LENGTH = 400;

// execFile's own message repeats the whole command line, prompt included, so
// the toast shows the tail of the command's stderr instead.
export const agentSolveErrorMessage = (error: unknown): string => {
  const stderr = (error as { stderr?: unknown })?.stderr;
  if (typeof stderr === 'string' && stderr.trim())
    return stderr.trim().slice(-ERROR_TAIL_LENGTH);
  return error instanceof Error
    ? error.message.slice(0, ERROR_TAIL_LENGTH)
    : String(error);
};
