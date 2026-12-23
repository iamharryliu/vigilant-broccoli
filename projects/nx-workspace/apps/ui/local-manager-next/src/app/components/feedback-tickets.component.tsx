'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  CONTENT_TYPE_HEADER,
  FEEDBACK_STATUS,
  FEEDBACK_TYPE,
  HTTP_METHOD,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import { Badge, Select } from '@vigilant-broccoli/react-lib';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import { authFetch } from '../../../libs/auth';
import { API_ENDPOINTS } from '../constants/api-endpoints';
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

const TICKET_STATUS_OPTIONS = Object.values(FEEDBACK_STATUS) as string[];

const TYPE_COLORS = {
  [FEEDBACK_TYPE.BUG]: 'red',
  [FEEDBACK_TYPE.UI]: 'purple',
  [FEEDBACK_TYPE.IDEA]: 'blue',
} as const;

const buildQuery = (filters: Record<string, string>) => {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== ALL_FILTER),
  );
  const query = params.toString();
  return query ? `?${query}` : '';
};

// Every visitor-supplied field below is untrusted: React text nodes only,
// never HTML or Markdown rendering, and the url stays plain text, not a link.
const TicketCard = ({
  ticket,
  onStatusChange,
}: {
  ticket: FeedbackTicket;
  onStatusChange: (ticket: FeedbackTicket, status: string) => void;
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
        <div className="ml-auto">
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

  const changeStatus = async (ticket: FeedbackTicket, nextStatus: string) => {
    if (nextStatus === ticket.status) return;
    const previousStatus = ticket.status;
    const setTicketStatus = (value: string) =>
      setTickets(current =>
        current.map(item =>
          item.id === ticket.id ? { ...item, status: value } : item,
        ),
      );
    setTicketStatus(nextStatus);
    try {
      const response = await authFetch(
        API_ENDPOINTS.feedbackTicket(ticket.id),
        {
          method: HTTP_METHOD.PATCH,
          headers: { [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      if (!response.ok) throw new Error((await response.json()).error);
    } catch (err) {
      setTicketStatus(previousStatus);
      toast.error(
        err instanceof Error ? err.message : 'Failed to update ticket status',
      );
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
            onStatusChange={changeStatus}
          />
        ))}
    </div>
  );
};
