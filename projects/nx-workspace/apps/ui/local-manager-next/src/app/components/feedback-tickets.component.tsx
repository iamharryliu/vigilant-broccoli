'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bot, ExternalLink, Link2, Loader2, RefreshCw } from 'lucide-react';
import {
  CONTENT_TYPE_HEADER,
  FEEDBACK_STATUS,
  FEEDBACK_TYPE,
  HTTP_METHOD,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import { Badge, Button, Input, Select } from '@vigilant-broccoli/react-lib';
import { VB_GITHUB_REPO_URL } from '@vigilant-broccoli/infrastructure';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import { authFetch } from '../../../libs/auth';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import {
  ACTIONS_RUN_ID_RE,
  AgentSolveRefreshResponse,
  isGithubPrUrl,
} from '../constants/agent-solve';
import {
  ALL_FILTER,
  FEEDBACK_APP_LABELS,
  FEEDBACK_APP_OPTIONS,
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_STATUS_OPTIONS,
  FEEDBACK_TYPE_LABELS,
  FEEDBACK_TYPE_OPTIONS,
  FeedbackTicket,
} from '../constants/feedback-tickets';
import { FeedbackTicketSolveDialog } from './feedback-ticket-solve-dialog.component';

const TICKET_STATUS_OPTIONS = Object.values(FEEDBACK_STATUS) as string[];

const TYPE_COLORS = {
  [FEEDBACK_TYPE.BUG]: 'red',
  [FEEDBACK_TYPE.UI]: 'purple',
  [FEEDBACK_TYPE.IDEA]: 'blue',
} as const;

const PR_STATE_COLORS: Record<string, 'green' | 'purple' | 'gray'> = {
  OPEN: 'green',
  MERGED: 'purple',
  CLOSED: 'gray',
};

const ACTIONS_RUN_URL = (runId: string) =>
  `${VB_GITHUB_REPO_URL}/actions/runs/${runId}`;

const LABEL = {
  SOLVE: 'Solve with agent',
  REFRESH: 'Refresh',
  LINK_PR: 'Link PR',
  PR: 'PR',
  RUN: 'Run',
  PR_URL_PLACEHOLDER: 'https://github.com/<owner>/<repo>/pull/<number>',
};

const MESSAGE = {
  REFRESH_ERROR: 'Failed to refresh the agent run',
  PR_FOUND: 'PR linked to the ticket',
  NO_PR_YET: 'No PR yet; refresh again once the run opens one',
  LINK_ERROR: 'Failed to link the PR',
  INVALID_PR_URL: 'Enter a https://github.com/<owner>/<repo>/pull/<number> URL',
  STATUS_ERROR: 'Failed to update ticket status',
};

const buildQuery = (filters: Record<string, string>) => {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== ALL_FILTER),
  );
  const query = params.toString();
  return query ? `?${query}` : '';
};

const patchTicket = async (id: string, body: Record<string, string>) => {
  const response = await authFetch(API_ENDPOINTS.feedbackTicket(id), {
    method: HTTP_METHOD.PATCH,
    headers: { [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data.ticket as FeedbackTicket;
};

// agent_run_id and pr_url are written only by the owner's own runs and the
// Link PR input (validated server-side), never by visitors.
const AgentRunDetails = ({
  ticket,
  prState,
  onTicketChange,
  onPrState,
}: {
  ticket: FeedbackTicket;
  prState: string | undefined;
  onTicketChange: (ticket: FeedbackTicket) => void;
  onPrState: (id: string, state: string | null) => void;
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [prInput, setPrInput] = useState('');
  const [linking, setLinking] = useState(false);
  const { agentRunId, prUrl } = ticket;
  const showLinkPr =
    !prUrl && (agentRunId || ticket.status === FEEDBACK_STATUS.IN_PROGRESS);
  if (!agentRunId && !prUrl && !showLinkPr) return null;

  const refresh = async () => {
    setRefreshing(true);
    try {
      const response = await authFetch(
        API_ENDPOINTS.feedbackTicketRefresh(ticket.id),
        { method: HTTP_METHOD.POST },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? MESSAGE.REFRESH_ERROR);
      const { ticket: updated, prState: state } =
        data as AgentSolveRefreshResponse;
      if (updated.prUrl && !prUrl) toast.success(MESSAGE.PR_FOUND);
      if (!updated.prUrl) toast.info(MESSAGE.NO_PR_YET);
      onTicketChange(updated);
      onPrState(ticket.id, state);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : MESSAGE.REFRESH_ERROR);
    } finally {
      setRefreshing(false);
    }
  };

  const linkPr = async () => {
    const value = prInput.trim();
    if (!isGithubPrUrl(value)) {
      toast.error(MESSAGE.INVALID_PR_URL);
      return;
    }
    setLinking(true);
    try {
      onTicketChange(await patchTicket(ticket.id, { prUrl: value }));
      setPrInput('');
      toast.success(MESSAGE.PR_FOUND);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : MESSAGE.LINK_ERROR);
    } finally {
      setLinking(false);
    }
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
      {agentRunId && (
        <span className="break-all">
          {LABEL.RUN}:{' '}
          {ACTIONS_RUN_ID_RE.test(agentRunId) ? (
            <a
              href={ACTIONS_RUN_URL(agentRunId)}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {agentRunId}
            </a>
          ) : (
            <code>{agentRunId}</code>
          )}
        </span>
      )}
      {isGithubPrUrl(prUrl) && (
        <a
          href={prUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 underline"
        >
          <ExternalLink size={12} />
          {LABEL.PR} #{prUrl.split('/').pop()}
        </a>
      )}
      {prState && (
        <Badge
          size="1"
          variant="soft"
          color={PR_STATE_COLORS[prState] ?? 'gray'}
        >
          {prState.toLowerCase()}
        </Badge>
      )}
      {(agentRunId || prUrl) && (
        <Button
          size="xs"
          variant="ghost"
          className="gap-1"
          onClick={refresh}
          disabled={refreshing}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          {LABEL.REFRESH}
        </Button>
      )}
      {showLinkPr && (
        <span className="flex items-center gap-1">
          <Input
            aria-label="Pull request URL"
            className="h-6 w-72 text-xs"
            placeholder={LABEL.PR_URL_PLACEHOLDER}
            value={prInput}
            onChange={event => setPrInput(event.target.value)}
          />
          <Button
            size="xs"
            variant="outline"
            className="gap-1"
            onClick={linkPr}
            disabled={!prInput.trim() || linking}
          >
            <Link2 size={12} />
            {LABEL.LINK_PR}
          </Button>
        </span>
      )}
    </div>
  );
};

// Every visitor-supplied field below is untrusted: React text nodes only,
// never HTML or Markdown rendering, and the url stays plain text, not a link.
const TicketCard = ({
  ticket,
  prState,
  onStatusChange,
  onSolve,
  onTicketChange,
  onPrState,
}: {
  ticket: FeedbackTicket;
  prState: string | undefined;
  onStatusChange: (ticket: FeedbackTicket, status: string) => void;
  onSolve: (ticket: FeedbackTicket) => void;
  onTicketChange: (ticket: FeedbackTicket) => void;
  onPrState: (id: string, state: string | null) => void;
}) => {
  const statusOptions = TICKET_STATUS_OPTIONS.includes(ticket.status)
    ? TICKET_STATUS_OPTIONS
    : [...TICKET_STATUS_OPTIONS, ticket.status];
  return (
    <div className="rounded-md border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          size="1"
          variant="soft"
          color={TYPE_COLORS[ticket.type as keyof typeof TYPE_COLORS] ?? 'gray'}
        >
          {FEEDBACK_TYPE_LABELS[ticket.type] ?? ticket.type}
        </Badge>
        <Badge size="1" variant="outline" color="gray">
          {FEEDBACK_APP_LABELS[ticket.app] ?? ticket.app}
        </Badge>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {new Date(ticket.createdAt).toLocaleString()}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => onSolve(ticket)}
          >
            <Bot size={16} />
            {LABEL.SOLVE}
          </Button>
          <Select
            aria-label="Ticket status"
            value={ticket.status}
            onValueChange={status => onStatusChange(ticket, status)}
            options={statusOptions}
            displayMapper={FEEDBACK_STATUS_LABELS}
            triggerClassName="h-8 w-32"
          />
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm">
        {ticket.message}
      </p>
      <p className="mt-2 whitespace-pre-wrap break-all text-xs text-gray-500 dark:text-gray-400">
        {ticket.url}
      </p>
      <p className="whitespace-pre-wrap break-all text-xs text-gray-500 dark:text-gray-400">
        {ticket.userAgent}
      </p>
      {ticket.consoleErrors.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs text-gray-500 dark:text-gray-400">
            Show console errors ({ticket.consoleErrors.length})
          </summary>
          <div className="mt-1 flex max-h-72 flex-col gap-1 overflow-auto">
            {ticket.consoleErrors.map((consoleError, index) => (
              <pre
                key={index}
                className="whitespace-pre-wrap break-words rounded bg-gray-50 p-2 text-xs dark:bg-gray-900"
              >
                {consoleError}
              </pre>
            ))}
          </div>
        </details>
      )}
      <AgentRunDetails
        ticket={ticket}
        prState={prState}
        onTicketChange={onTicketChange}
        onPrState={onPrState}
      />
    </div>
  );
};

export const FeedbackTicketsComponent = () => {
  const [tickets, setTickets] = useState<FeedbackTicket[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [app, setApp] = useState(ALL_FILTER);
  const [status, setStatus] = useState(ALL_FILTER);
  const [type, setType] = useState(ALL_FILTER);
  const [solveTicket, setSolveTicket] = useState<FeedbackTicket | null>(null);
  const [prStates, setPrStates] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoaded(false);
    try {
      const response = await authFetch(
        `${API_ENDPOINTS.FEEDBACK_TICKETS}${buildQuery({ app, status, type })}`,
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setTickets(data.tickets);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tickets');
    } finally {
      setLoaded(true);
    }
  }, [app, status, type]);

  useEffect(() => {
    load();
  }, [load]);

  const replaceTicket = (updated: FeedbackTicket) =>
    setTickets(current =>
      current.map(item => (item.id === updated.id ? updated : item)),
    );

  const setPrState = (id: string, state: string | null) =>
    setPrStates(current => {
      const next = { ...current };
      if (state) next[id] = state;
      else delete next[id];
      return next;
    });

  const changeStatus = async (ticket: FeedbackTicket, nextStatus: string) => {
    if (nextStatus === ticket.status) return;
    const setTicketStatus = (value: string) =>
      setTickets(current =>
        current.map(item =>
          item.id === ticket.id ? { ...item, status: value } : item,
        ),
      );
    setTicketStatus(nextStatus);
    try {
      await patchTicket(ticket.id, { status: nextStatus });
    } catch (err) {
      setTicketStatus(ticket.status);
      toast.error(err instanceof Error ? err.message : MESSAGE.STATUS_ERROR);
    }
  };

  return (
    <div className="flex flex-col gap-3 overflow-y-auto">
      <div className="flex flex-wrap gap-2">
        <Select
          aria-label="Filter by app"
          value={app}
          onValueChange={setApp}
          options={FEEDBACK_APP_OPTIONS}
          displayMapper={FEEDBACK_APP_LABELS}
          triggerClassName="h-8 w-44"
        />
        <Select
          aria-label="Filter by status"
          value={status}
          onValueChange={setStatus}
          options={FEEDBACK_STATUS_OPTIONS}
          displayMapper={FEEDBACK_STATUS_LABELS}
          triggerClassName="h-8 w-40"
        />
        <Select
          aria-label="Filter by type"
          value={type}
          onValueChange={setType}
          options={FEEDBACK_TYPE_OPTIONS}
          displayMapper={FEEDBACK_TYPE_LABELS}
          triggerClassName="h-8 w-40"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loaded && (
        <Loader2
          size={18}
          className="animate-spin text-gray-500 dark:text-gray-400"
          aria-label="Loading tickets"
        />
      )}
      {loaded && !error && !tickets.length && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No tickets found.
        </p>
      )}
      {loaded &&
        tickets.map(ticket => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            prState={prStates[ticket.id]}
            onStatusChange={changeStatus}
            onSolve={setSolveTicket}
            onTicketChange={replaceTicket}
            onPrState={setPrState}
          />
        ))}
      <FeedbackTicketSolveDialog
        ticket={solveTicket}
        onClose={() => setSolveTicket(null)}
        onStarted={replaceTicket}
      />
    </div>
  );
};
