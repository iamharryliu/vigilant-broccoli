'use client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  SegmentedControl,
  Text,
  Textarea,
} from '@vigilant-broccoli/react-lib';
import { useState } from 'react';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { authFetch } from '../../../libs/auth';
import { EventCalendar } from '../constants/event-calendars';

const SHARE_ROLE = { READER: 'reader', WRITER: 'writer' } as const;
type ShareRole = (typeof SHARE_ROLE)[keyof typeof SHARE_ROLE];

const SHARE_RESULT_OK = 'shared';
const SHARE_ERROR = 'Failed to share calendar';
const MAX_EMAILS = 20;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_SEPARATOR_PATTERN = /[\s,;]+/;

const ROLE_OPTIONS = [
  { value: SHARE_ROLE.READER, label: 'See all event details' },
  { value: SHARE_ROLE.WRITER, label: 'Make changes to events' },
];

type ShareResult = { email: string; result: string };

const parseEmails = (text: string) => [
  ...new Set(
    text
      .split(EMAIL_SEPARATOR_PATTERN)
      .map(email => email.trim())
      .filter(Boolean),
  ),
];

export const ShareEventCalendarDialog = ({
  calendar,
  onClose,
}: {
  calendar: EventCalendar;
  onClose: () => void;
}) => {
  const [text, setText] = useState('');
  const [role, setRole] = useState<ShareRole>(SHARE_ROLE.READER);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ShareResult[] | null>(null);

  const emails = parseEmails(text);
  const invalid = emails.filter(email => !EMAIL_PATTERN.test(email));
  const tooMany = emails.length > MAX_EMAILS;
  const canSubmit = !!emails.length && !invalid.length && !tooMany;

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await authFetch(
        API_ENDPOINTS.eventCalendarShare(calendar.id),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emails, role }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? SHARE_ERROR);
        return;
      }
      setResults(data.results);
    } catch {
      setError(SHARE_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Share &quot;{calendar.name}&quot;</DialogTitle>
        <div className="flex flex-col gap-3">
          <Text size="1" color="gray">
            Google emails each address an invitation to join this calendar.
          </Text>
          <Textarea
            placeholder="Email addresses, separated by commas, spaces or new lines"
            value={text}
            onChange={event => {
              setText(event.target.value);
              setResults(null);
            }}
          />
          {invalid.length > 0 && (
            <Text size="1" color="red">
              Invalid: {invalid.join(', ')}
            </Text>
          )}
          {tooMany && (
            <Text size="1" color="red">
              At most {MAX_EMAILS} addresses at a time.
            </Text>
          )}
          <SegmentedControl<ShareRole>
            label="Permission"
            fullWidth
            value={role}
            onChange={setRole}
            options={ROLE_OPTIONS}
          />
          {error && (
            <Text size="1" color="red">
              {error}
            </Text>
          )}
          {results && (
            <div className="flex flex-col gap-1">
              {results.map(({ email, result }) => (
                <Text
                  key={email}
                  size="1"
                  color={result === SHARE_RESULT_OK ? 'green' : 'red'}
                >
                  {email}: {result}
                </Text>
              ))}
            </div>
          )}
          <Button onClick={submit} loading={submitting} disabled={!canSubmit}>
            Share
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
