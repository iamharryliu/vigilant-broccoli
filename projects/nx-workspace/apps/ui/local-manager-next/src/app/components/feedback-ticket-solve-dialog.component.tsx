'use client';

import { useEffect, useState } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';
import {
  CONTENT_TYPE_HEADER,
  HTTP_METHOD,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import {
  Button,
  Callout,
  CalloutIcon,
  CalloutText,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  Select,
  Text,
} from '@vigilant-broccoli/react-lib';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import { authFetch } from '../../../libs/auth';
import { DEMO_DISABLED_MESSAGE, IS_DEMO } from '../../../libs/demo/demo-mode';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import {
  AGENT_SOLVE_DEFAULT_MODEL,
  AGENT_SOLVE_MODELS,
  AGENT_SOLVE_OPTION,
  AGENT_SOLVE_OPTION_DETAILS,
  AGENT_SOLVE_OPTIONS,
  AGENT_SOLVE_VM_AGENT,
  AGENT_SOLVE_VM_AGENT_LABELS,
  AGENT_SOLVE_VM_AGENTS,
  AgentSolveAvailability,
  AgentSolveOption,
  AgentSolveRequest,
  AgentSolveResponse,
  AgentSolveVmAgent,
} from '../constants/agent-solve';
import {
  FEEDBACK_TYPE_LABELS,
  FeedbackTicket,
} from '../constants/feedback-tickets';

const DIALOG_TITLE = 'Solve with agent';
const OPTIONS_ERROR = 'Failed to load solve options';
const START_ERROR = 'Failed to start the agent solve';
const UNSANDBOXED_WARNING =
  'This runs Claude with auto permissions directly on this machine, outside any sandbox, with visitor-written ticket text in its prompt. Use it only for tickets you have read and trust.';
const UNSANDBOXED_CONFIRMATION =
  'I have read this ticket and accept running an unsandboxed agent on this machine.';
const PROMPT_NOTE =
  'The server builds the prompt from the stored ticket inside a fixed task frame that quotes the ticket as untrusted data.';
const STARTED = (agentRunId: string | null) =>
  agentRunId
    ? `Agent solve started (${agentRunId})`
    : 'Agent solve dispatched; the run was not listed yet, so find it and its PR in GitHub Actions';

const DEMO_AVAILABILITY: AgentSolveAvailability[] = AGENT_SOLVE_OPTIONS.map(
  option => ({ option, available: false, reason: DEMO_DISABLED_MESSAGE }),
);

const usesClaudeModel = (
  option: AgentSolveOption,
  vmAgent: AgentSolveVmAgent,
) =>
  option !== AGENT_SOLVE_OPTION.CODE_SERVER_VM ||
  vmAgent === AGENT_SOLVE_VM_AGENT.CLAUDE;

// Opening the dialog starts nothing: a run starts only from the Start button.
export const FeedbackTicketSolveDialog = ({
  ticket,
  onClose,
  onStarted,
}: {
  ticket: FeedbackTicket | null;
  onClose: () => void;
  onStarted: (ticket: FeedbackTicket) => void;
}) => {
  const [availability, setAvailability] = useState<
    AgentSolveAvailability[] | null
  >(null);
  const [option, setOption] = useState<AgentSolveOption | null>(null);
  const [model, setModel] = useState(AGENT_SOLVE_DEFAULT_MODEL);
  const [vmAgent, setVmAgent] = useState<AgentSolveVmAgent>(
    AGENT_SOLVE_VM_AGENT.CODEX,
  );
  const [acknowledged, setAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const ticketId = ticket?.id;

  useEffect(() => {
    if (!ticketId) return;
    setAvailability(null);
    setOption(null);
    setAcknowledged(false);
    const apply = (options: AgentSolveAvailability[]) => {
      setAvailability(options);
      setOption(options.find(entry => entry.available)?.option ?? null);
    };
    if (IS_DEMO) {
      apply(DEMO_AVAILABILITY);
      return;
    }
    authFetch(API_ENDPOINTS.FEEDBACK_TICKET_SOLVE_OPTIONS)
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? OPTIONS_ERROR);
        apply(data.options);
      })
      .catch(err => {
        toast.error(err instanceof Error ? err.message : OPTIONS_ERROR);
        apply(
          AGENT_SOLVE_OPTIONS.map(entry => ({
            option: entry,
            available: false,
            reason: OPTIONS_ERROR,
          })),
        );
      });
  }, [ticketId]);

  const isTmux = option === AGENT_SOLVE_OPTION.LOCAL_TMUX;
  const canStart = Boolean(option) && !submitting && (!isTmux || acknowledged);

  const start = async () => {
    if (!ticket || !option || !canStart) return;
    setSubmitting(true);
    const body: AgentSolveRequest = {
      option,
      ...(usesClaudeModel(option, vmAgent) ? { model } : {}),
      ...(option === AGENT_SOLVE_OPTION.CODE_SERVER_VM ? { vmAgent } : {}),
      ...(isTmux ? { acknowledgeUnsandboxed: acknowledged } : {}),
    };
    try {
      const response = await authFetch(
        API_ENDPOINTS.feedbackTicketSolve(ticket.id),
        {
          method: HTTP_METHOD.POST,
          headers: { [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE },
          body: JSON.stringify(body),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? START_ERROR);
      const { ticket: updated, agentRunId } = data as AgentSolveResponse;
      if (agentRunId) toast.success(STARTED(agentRunId));
      else toast.info(STARTED(agentRunId));
      onStarted(updated);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : START_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={ticket !== null}
      onOpenChange={open => !open && !submitting && onClose()}
    >
      <DialogContent
        className="block w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto"
        aria-describedby={undefined}
        showCloseButton={false}
        style={{ maxWidth: '560px' }}
      >
        {ticket && (
          <>
            <DialogTitle className="mb-1 text-xl font-bold leading-7 tracking-normal">
              {DIALOG_TITLE}
            </DialogTitle>
            <Text size="2" color="gray">
              {FEEDBACK_TYPE_LABELS[ticket.type] ?? ticket.type}: {PROMPT_NOTE}
            </Text>
            {!availability ? (
              <Loader2
                size={18}
                className="mt-4 animate-spin text-gray-500 dark:text-gray-400"
                aria-label="Loading solve options"
              />
            ) : (
              <fieldset className="mt-4 flex flex-col gap-2">
                <legend className="sr-only">How to run the solve</legend>
                {availability.map(entry => {
                  const details = AGENT_SOLVE_OPTION_DETAILS[entry.option];
                  const inputId = `agent-solve-${entry.option}`;
                  return (
                    <label
                      key={entry.option}
                      htmlFor={inputId}
                      className={`flex items-start gap-2 rounded-md border border-gray-200 p-2 dark:border-gray-800 ${
                        entry.available
                          ? 'cursor-pointer'
                          : 'cursor-not-allowed opacity-60'
                      }`}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name="agent-solve-option"
                        className="mt-1"
                        value={entry.option}
                        checked={option === entry.option}
                        disabled={!entry.available || submitting}
                        onChange={() => {
                          setOption(entry.option);
                          setAcknowledged(false);
                        }}
                      />
                      <span className="flex flex-col">
                        <span className="text-sm font-medium">
                          {details.label}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {details.description}
                        </span>
                        {!entry.available && entry.reason && (
                          <span className="text-xs text-red-600 dark:text-red-400">
                            Unavailable: {entry.reason}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            )}
            {option && (
              <div className="mt-4 flex flex-wrap gap-2">
                {option === AGENT_SOLVE_OPTION.CODE_SERVER_VM && (
                  <Select
                    aria-label="VM agent"
                    value={vmAgent}
                    onValueChange={value =>
                      setVmAgent(value as AgentSolveVmAgent)
                    }
                    options={AGENT_SOLVE_VM_AGENTS}
                    displayMapper={AGENT_SOLVE_VM_AGENT_LABELS}
                    triggerClassName="h-8 w-32"
                  />
                )}
                {usesClaudeModel(option, vmAgent) && (
                  <Select
                    aria-label="Claude model"
                    value={model}
                    onValueChange={setModel}
                    options={AGENT_SOLVE_MODELS}
                    triggerClassName="h-8 w-32"
                  />
                )}
              </div>
            )}
            {isTmux && (
              <>
                <Callout color="orange" className="mt-4">
                  <CalloutIcon>
                    <TriangleAlert size={16} />
                  </CalloutIcon>
                  <CalloutText>{UNSANDBOXED_WARNING}</CalloutText>
                </Callout>
                <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
                  <Checkbox
                    className="mt-0.5"
                    checked={acknowledged}
                    onCheckedChange={checked =>
                      setAcknowledged(checked === true)
                    }
                  />
                  {UNSANDBOXED_CONFIRMATION}
                </label>
              </>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <DialogClose asChild>
                <Button size="sm" variant="secondary" disabled={submitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button size="sm" onClick={start} disabled={!canStart}>
                {submitting ? 'Starting…' : 'Start'}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
