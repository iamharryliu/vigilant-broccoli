'use client';

import {
  FormEvent,
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Bug, Lightbulb, Palette } from 'lucide-react';
import {
  FEEDBACK_LIMITS,
  FEEDBACK_SERVICE_ENDPOINT,
  FEEDBACK_TYPE,
  FeedbackApp,
  FeedbackPayload,
  FeedbackType,
  HONEYPOT_FIELD_NAME,
  HTTP_HEADERS,
  HTTP_METHOD,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { useRecentConsoleErrors } from '../hooks/useRecentConsoleErrors';
import { Button } from './Button';
import { Callout, CalloutText } from './Callout';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './Dialog';
import { DialogActions } from './DialogActions';
import { HoneypotField } from './HoneypotField';
import { SegmentedControl } from './SegmentedControl';
import { Textarea } from './Textarea';

const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: { sitekey: string; callback: (token: string) => void },
  ) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const FEEDBACK_DIALOG_LABELS = {
  // For the app's own entry point, such as a sidebar row.
  trigger: 'Send feedback',
  title: 'Send feedback',
  description:
    'Report a bug, a UI problem or an idea. The page address, your browser and recent console errors are attached.',
  typeLabel: 'Feedback type',
  bug: 'Bug',
  ui: 'UI',
  idea: 'Idea',
  messagePlaceholder: 'What happened, or what would you change?',
  submit: 'Send',
  cancel: 'Cancel',
  close: 'Close',
  success: 'Thanks, your feedback was sent.',
  error: 'Could not send feedback. Try again later.',
  rateLimited: 'Too many reports. Wait a minute and try again.',
};

export type FeedbackDialogLabels = typeof FEEDBACK_DIALOG_LABELS;

const SUBMIT_STATUS = {
  IDLE: 'idle',
  SUBMITTING: 'submitting',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

type SubmitStatus = (typeof SUBMIT_STATUS)[keyof typeof SUBMIT_STATUS];

// Origin and path only: query strings and hashes can carry tokens (OAuth
// callbacks, magic links) that must not land in a ticket.
const getCurrentRoute = () =>
  `${window.location.origin}${window.location.pathname}`;

const loadTurnstile = () =>
  new Promise<TurnstileApi>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const existing = document.getElementById(TURNSTILE_SCRIPT_ID);
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () =>
      window.turnstile ? resolve(window.turnstile) : reject(),
    );
    script.addEventListener('error', () => reject());
    if (existing) return;
    script.id = TURNSTILE_SCRIPT_ID;
    (script as HTMLScriptElement).src = TURNSTILE_SCRIPT_URL;
    (script as HTMLScriptElement).async = true;
    document.head.appendChild(script);
  });

const TurnstileChallenge = ({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let widgetId: string | undefined;
    let cancelled = false;
    loadTurnstile()
      .then(turnstile => {
        if (cancelled || !containerRef.current) return;
        widgetId = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          callback: onToken,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [siteKey, onToken]);

  return <div ref={containerRef} />;
};

// Undefined when no service URL is configured, so entry points can hide.
const FeedbackDialogContext = createContext<(() => void) | undefined>(
  undefined,
);

export const useOpenFeedback = () => useContext(FeedbackDialogContext);

export interface FeedbackProviderProps {
  // Base URL of feedback-service; the dialog posts to `<serviceUrl>/feedback`.
  // Unset (e.g. demo builds) mounts no dialog and `useOpenFeedback` returns undefined.
  serviceUrl?: string;
  // Must be one of the service's allowlisted apps.
  app: FeedbackApp;
  // Renders a Turnstile challenge; only needed when the service sets TURNSTILE_SECRET_KEY.
  turnstileSiteKey?: string;
  labels?: Partial<FeedbackDialogLabels>;
  children: ReactNode;
}

export function FeedbackProvider({
  serviceUrl,
  children,
  ...props
}: FeedbackProviderProps) {
  if (!serviceUrl) return <>{children}</>;
  return (
    <ConfiguredFeedbackProvider serviceUrl={serviceUrl} {...props}>
      {children}
    </ConfiguredFeedbackProvider>
  );
}

function ConfiguredFeedbackProvider({
  serviceUrl,
  app,
  turnstileSiteKey,
  labels: labelOverrides,
  children,
}: FeedbackProviderProps & { serviceUrl: string }) {
  const labels = { ...FEEDBACK_DIALOG_LABELS, ...labelOverrides };
  const getConsoleErrors = useRecentConsoleErrors({
    maxCount: FEEDBACK_LIMITS.CONSOLE_ERRORS_MAX_COUNT,
    maxLength: FEEDBACK_LIMITS.CONSOLE_ERROR_MAX_LENGTH,
  });
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FeedbackType>(FEEDBACK_TYPE.BUG);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string>();
  const [renderedAt, setRenderedAt] = useState(0);
  const [status, setStatus] = useState<SubmitStatus>(SUBMIT_STATUS.IDLE);
  const [errorMessage, setErrorMessage] = useState('');

  const typeOptions = [
    { value: FEEDBACK_TYPE.BUG, label: labels.bug, icon: <Bug size={14} /> },
    { value: FEEDBACK_TYPE.UI, label: labels.ui, icon: <Palette size={14} /> },
    {
      value: FEEDBACK_TYPE.IDEA,
      label: labels.idea,
      icon: <Lightbulb size={14} />,
    },
  ];

  // Stable so the context value does not re-render every entry point.
  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) return;
    setRenderedAt(Date.now());
    setStatus(SUBMIT_STATUS.IDLE);
  }, []);
  const openFeedback = useCallback(
    () => handleOpenChange(true),
    [handleOpenChange],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(SUBMIT_STATUS.SUBMITTING);
    const consoleErrors = getConsoleErrors();
    const payload: FeedbackPayload = {
      app,
      type,
      message,
      url: getCurrentRoute(),
      userAgent: navigator.userAgent.slice(
        0,
        FEEDBACK_LIMITS.USER_AGENT_MAX_LENGTH,
      ),
      ...(consoleErrors.length && { consoleErrors }),
      [HONEYPOT_FIELD_NAME]: honeypot,
      renderedAt,
      submittedAt: Date.now(),
      ...(turnstileToken && { turnstileToken }),
    };
    try {
      const response = await fetch(
        `${serviceUrl.replace(/\/$/, '')}/${FEEDBACK_SERVICE_ENDPOINT.FEEDBACK}`,
        {
          method: HTTP_METHOD.POST,
          headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
          body: JSON.stringify(payload),
        },
      );
      if (response.ok) {
        // The success view hides the form, so clearing it now means the next
        // open starts blank.
        setMessage('');
        setType(FEEDBACK_TYPE.BUG);
        setTurnstileToken(undefined);
        setStatus(SUBMIT_STATUS.SUCCESS);
        return;
      }
      setErrorMessage(
        response.status === HTTP_STATUS_CODES.TOO_MANY_REQUESTS
          ? labels.rateLimited
          : labels.error,
      );
    } catch {
      setErrorMessage(labels.error);
    }
    setStatus(SUBMIT_STATUS.ERROR);
  };

  const isSuccess = status === SUBMIT_STATUS.SUCCESS;
  const trimmedLength = message.trim().length;

  return (
    <FeedbackDialogContext.Provider value={openFeedback}>
      {children}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels.title}</DialogTitle>
            <DialogDescription>{labels.description}</DialogDescription>
          </DialogHeader>
          {isSuccess ? (
            <>
              <Callout color="green">
                <CalloutText>{labels.success}</CalloutText>
              </Callout>
              <div className="flex justify-end">
                <Button type="button" onClick={() => handleOpenChange(false)}>
                  {labels.close}
                </Button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <SegmentedControl
                label={labels.typeLabel}
                value={type}
                options={typeOptions}
                onChange={setType}
                fullWidth
              />
              <Textarea
                aria-label={labels.title}
                placeholder={labels.messagePlaceholder}
                value={message}
                onChange={event => setMessage(event.target.value)}
                maxLength={FEEDBACK_LIMITS.MESSAGE_MAX_LENGTH}
                rows={5}
                required
              />
              <HoneypotField value={honeypot} onChange={setHoneypot} />
              {turnstileSiteKey && (
                <TurnstileChallenge
                  siteKey={turnstileSiteKey}
                  onToken={setTurnstileToken}
                />
              )}
              {status === SUBMIT_STATUS.ERROR && (
                <Callout color="red">
                  <CalloutText>{errorMessage}</CalloutText>
                </Callout>
              )}
              <DialogActions
                onCancel={() => handleOpenChange(false)}
                cancelLabel={labels.cancel}
                submitLabel={labels.submit}
                submitting={status === SUBMIT_STATUS.SUBMITTING}
                submitDisabled={
                  trimmedLength < FEEDBACK_LIMITS.MESSAGE_MIN_LENGTH ||
                  (Boolean(turnstileSiteKey) && !turnstileToken)
                }
              />
            </form>
          )}
        </DialogContent>
      </Dialog>
    </FeedbackDialogContext.Provider>
  );
}
