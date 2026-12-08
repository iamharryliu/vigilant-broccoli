'use client';

import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import {
  DIFF_LINE_KIND,
  DiffLineKind,
  diffLines,
} from '../utils/document-diff.utils';
import { Button } from './Button';
import { ChatSendButton } from './ChatSendButton';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
} from './Dialog';
import { Text } from './Text';
import { Textarea } from './Textarea';

const DEFAULT_TITLE = 'AI edit';
const PLACEHOLDER = 'Ask a question or describe an edit…';
const DEFAULT_EMPTY_TEXT =
  'Ask about this document or request an edit: rewrite it, organize notes, fix spelling, or add content.';
const EMPTY_DOCUMENT_HINT =
  'The document is empty, so I can draft new content for you.';
const SUGGESTIONS_LABEL = 'Try:';
const ERROR_TEXT = 'The assistant could not respond.';
const APPLY_ERROR_TEXT = 'The edit could not be applied.';
const STALE_TEXT =
  'The document changed after this edit was proposed, so it can no longer be applied.';
const PROPOSAL_STATE = {
  PENDING: 'pending',
  APPLIED: 'applied',
  DISMISSED: 'dismissed',
} as const;
const DIFF_CLASS: Record<DiffLineKind, string> = {
  [DIFF_LINE_KIND.SAME]: 'text-muted-foreground',
  [DIFF_LINE_KIND.ADDED]: 'bg-green-500/20',
  [DIFF_LINE_KIND.REMOVED]: 'bg-red-500/20 line-through',
};
const DIFF_PREFIX: Record<DiffLineKind, string> = {
  [DIFF_LINE_KIND.SAME]: '  ',
  [DIFF_LINE_KIND.ADDED]: '+ ',
  [DIFF_LINE_KIND.REMOVED]: '- ',
};

type ProposalState = (typeof PROPOSAL_STATE)[keyof typeof PROPOSAL_STATE];

interface Proposal {
  base: string;
  proposed: string;
  state: ProposalState;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  proposal?: Proposal;
}

export interface DocumentAssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface DocumentAssistantTurn {
  reply: string;
  // `null` when the assistant proposes no edit.
  updatedDocument: string | null;
}

export interface DocumentAssistantSuggestion {
  label: string;
  prompt: string;
}

export interface DocumentAssistantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Resolves `null` or rejects when the assistant is unavailable. */
  ask: (
    document: string,
    messages: DocumentAssistantMessage[],
  ) => Promise<DocumentAssistantTurn | null>;
  /** False pauses requests (e.g. no session yet) without showing an error. */
  canAsk?: boolean;
  /** The chat resets when this changes (the document or board in view). */
  resetKey: string;
  content: string;
  /** Applies a proposed document; reject to show that it failed. */
  setContent: (content: string) => void | Promise<void>;
  /** The document pane beside the chat; the chat takes the full width without it. */
  editor?: ReactNode;
  title?: string;
  emptyText?: string;
  /** Chips that fill the message box with a ready-made request. */
  suggestions?: DocumentAssistantSuggestion[];
}

export function DocumentAssistantDialog({
  open,
  onOpenChange,
  ask,
  canAsk = true,
  resetKey,
  content,
  setContent,
  editor,
  title = DEFAULT_TITLE,
  emptyText = DEFAULT_EMPTY_TEXT,
  suggestions,
}: DocumentAssistantDialogProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [failedHistory, setFailedHistory] = useState<ChatMessage[] | null>(
    null,
  );
  const [applyFailed, setApplyFailed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);
  const contentRef = useRef(content);
  contentRef.current = content;

  useEffect(() => {
    requestIdRef.current++;
    setMessages([]);
    setInput('');
    setSending(false);
    setFailedHistory(null);
    setApplyFailed(false);
  }, [resetKey]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, sending, failedHistory]);

  const run = async (history: ChatMessage[]) => {
    if (!canAsk) return;
    const requestId = ++requestIdRef.current;
    const base = contentRef.current;
    setMessages(history);
    setFailedHistory(null);
    setSending(true);

    const turn = await ask(
      base,
      history.map(({ role, content: text }) => ({ role, content: text })),
    ).catch(() => null);

    if (requestId !== requestIdRef.current) return;
    setSending(false);
    if (!turn || typeof turn.reply !== 'string') {
      setFailedHistory(history);
      return;
    }
    const reply: ChatMessage = {
      role: 'assistant',
      content: turn.reply,
      proposal:
        typeof turn.updatedDocument === 'string'
          ? {
              base,
              proposed: turn.updatedDocument,
              state: PROPOSAL_STATE.PENDING,
            }
          : undefined,
    };
    setMessages([...history, reply]);
  };

  const send = () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    run([...messages, { role: 'user', content: text }]);
  };

  const setProposalState = (index: number, state: ProposalState) =>
    setMessages(prev =>
      prev.map((m, i) =>
        i === index && m.proposal
          ? { ...m, proposal: { ...m.proposal, state } }
          : m,
      ),
    );

  const apply = async (index: number) => {
    const proposal = messages[index]?.proposal;
    if (!proposal || proposal.base !== contentRef.current) return;
    setApplyFailed(false);
    try {
      await setContent(proposal.proposed);
      setProposalState(index, PROPOSAL_STATE.APPLIED);
    } catch {
      setApplyFailed(true);
    }
  };

  const regenerate = (index: number) => run(messages.slice(0, index));

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const renderProposal = (proposal: Proposal, index: number) => {
    if (proposal.state === PROPOSAL_STATE.APPLIED)
      return (
        <Text size="1" color="green">
          Edit applied. Use undo in the editor to revert it.
        </Text>
      );
    if (proposal.state === PROPOSAL_STATE.DISMISSED)
      return (
        <Text size="1" color="gray">
          Edit dismissed.
        </Text>
      );

    const isStale = proposal.base !== content;
    return (
      <div className="mt-2 flex flex-col gap-2">
        <pre className="max-h-60 overflow-auto rounded border border-border bg-background p-2 font-mono text-xs">
          {diffLines(proposal.base, proposal.proposed).map((line, i) => (
            <div
              key={i}
              className={cn('whitespace-pre-wrap', DIFF_CLASS[line.kind])}
            >
              {DIFF_PREFIX[line.kind]}
              {line.text}
            </div>
          ))}
        </pre>
        {isStale && (
          <Text size="1" color="red" role="alert">
            {STALE_TEXT}
          </Text>
        )}
        {applyFailed && (
          <Text size="1" color="red" role="alert">
            {APPLY_ERROR_TEXT}
          </Text>
        )}
        <div className="flex flex-wrap gap-2">
          {isStale ? (
            <Button
              size="sm"
              disabled={sending}
              onClick={() => regenerate(index)}
            >
              Regenerate with latest content
            </Button>
          ) : (
            <Button size="sm" onClick={() => apply(index)}>
              Apply
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setProposalState(index, PROPOSAL_STATE.DISMISSED)}
          >
            Dismiss
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        fullScreenOnMobile
        className={cn(
          'flex h-[85dvh] w-[calc(100%-2rem)] max-w-[1200px] flex-col gap-3',
          FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
        )}
      >
        <DialogTitle className="truncate text-xl font-bold leading-7 tracking-normal">
          {title}
        </DialogTitle>
        <div
          className={cn(
            'grid min-h-0 flex-1 grid-cols-1 gap-4',
            Boolean(editor) && 'grid-rows-2 md:grid-cols-2 md:grid-rows-1',
          )}
        >
          {editor && <div className="flex min-h-0 flex-col">{editor}</div>}
          <div className="flex min-h-0 flex-col gap-3">
            <div
              ref={scrollRef}
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
              aria-live="polite"
            >
              {messages.length === 0 && !sending && (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
                  <Text align="center" color="gray" size="2">
                    {emptyText}
                  </Text>
                  {content.trim() === '' && (
                    <Text align="center" color="gray" size="2">
                      {EMPTY_DOCUMENT_HINT}
                    </Text>
                  )}
                </div>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={cn(
                      'max-w-[90%] rounded-lg px-3 py-2',
                      m.role === 'user' ? 'bg-primary/10' : 'bg-muted',
                    )}
                  >
                    <Text size="2" className="whitespace-pre-wrap">
                      {m.content}
                    </Text>
                    {m.proposal && renderProposal(m.proposal, i)}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-lg bg-muted px-3 py-2">
                    <Text size="2" color="gray">
                      Thinking…
                    </Text>
                  </div>
                </div>
              )}
              {failedHistory && (
                <div className="flex items-center gap-2" role="alert">
                  <Text size="2" color="red">
                    {ERROR_TEXT}
                  </Text>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => run(failedHistory)}
                  >
                    Retry
                  </Button>
                </div>
              )}
            </div>
            {suggestions && suggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {SUGGESTIONS_LABEL}
                </span>
                {suggestions.map(suggestion => (
                  <Button
                    key={suggestion.label}
                    size="sm"
                    variant="outline"
                    className="rounded-full border-primary/40 bg-primary/5 font-medium text-primary hover:bg-primary/10"
                    disabled={sending}
                    onClick={() => setInput(suggestion.prompt)}
                  >
                    {suggestion.label}
                  </Button>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2">
              <Textarea
                className="min-h-[44px] grow"
                rows={2}
                placeholder={PLACEHOLDER}
                aria-label="Message the document assistant"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                disabled={sending}
              />
              <ChatSendButton
                isStreaming={false}
                isDisabled={!input.trim() || sending}
                onSend={send}
                onStop={() => undefined}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
