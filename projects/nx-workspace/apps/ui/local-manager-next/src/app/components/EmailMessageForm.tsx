'use client';
import { HTTP_METHOD, HTTP_HEADERS } from '@vigilant-broccoli/common-js';
import { Button, Input, Textarea } from '@vigilant-broccoli/react-lib';
import { EMAIL_ADDRESS } from '@harry/personal';
import { useState } from 'react';
import { authFetch } from '../../../libs/auth';
import { DEMO_USER, IS_DEMO } from '../../../libs/demo/demo-mode';

const API_BASE_URL = '';

interface EmailMessageFormProps {
  defaultFrom?: string;
  defaultTo?: string;
  defaultSubject?: string;
  defaultText?: string;
  defaultHtml?: string;
  onSuccess?: () => void;
}

export const EmailMessageForm = ({
  defaultFrom = '',
  defaultTo = IS_DEMO ? DEMO_USER.EMAIL : EMAIL_ADDRESS,
  defaultSubject = 'Default subject',
  defaultText = 'Default text',
  defaultHtml = '',
  onSuccess,
}: EmailMessageFormProps) => {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState(defaultSubject);
  const [text, setText] = useState(defaultText);
  const [html, setHtml] = useState(defaultHtml);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setLoading(true);
    setResult('');
    setError('');

    const response = await authFetch(`${API_BASE_URL}/api/send-email-message`, {
      method: HTTP_METHOD.POST,
      headers: {
        ...HTTP_HEADERS.CONTENT_TYPE.JSON,
      },
      body: JSON.stringify({
        from: from || undefined,
        to,
        subject,
        text: text || undefined,
        html: html || undefined,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      setError(text || `Error: ${response.status} ${response.statusText}`);
      setLoading(false);
      return;
    }

    const data = await response.json();
    setResult(JSON.stringify(data, null, 2));
    setLoading(false);

    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm mb-1">From (optional)</label>
          <Input
            value={from}
            onChange={e => setFrom(e.target.value)}
            placeholder="sender@example.com"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">To</label>
          <Input
            value={to}
            onChange={e => setTo(e.target.value)}
            placeholder="receiver@example.com"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm mb-1">Subject</label>
        <Input
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Email subject"
        />
      </div>
      <div>
        <label className="block text-sm mb-1">Text (optional)</label>
        <Textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Plain text message"
          rows={3}
        />
      </div>
      <div>
        <label className="block text-sm mb-1">HTML (optional)</label>
        <Textarea
          value={html}
          onChange={e => setHtml(e.target.value)}
          placeholder="<p>HTML message</p>"
          rows={3}
        />
      </div>
      <Button onClick={handleSubmit} disabled={loading || !to || !subject}>
        {loading ? 'Sending...' : 'Send Email'}
      </Button>
      {error && (
        <div>
          <label className="block text-sm mb-1 text-red-600 dark:text-red-400">
            Error
          </label>
          <pre className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-2 rounded text-xs overflow-auto text-red-900 dark:text-red-100">
            {error}
          </pre>
        </div>
      )}
      {result && (
        <div>
          <label className="block text-sm mb-1 text-green-600 dark:text-green-400">
            Success
          </label>
          <pre className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-2 rounded text-xs overflow-auto text-green-900 dark:text-green-100">
            {result}
          </pre>
        </div>
      )}
    </div>
  );
};
