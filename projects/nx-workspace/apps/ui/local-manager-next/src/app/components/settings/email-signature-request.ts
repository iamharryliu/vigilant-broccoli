import { HTTP_HEADERS, HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { authFetch } from '../../../../libs/auth';

const REQUEST_ERROR = 'Request failed';

const RECONNECT_STATUSES: number[] = [
  HTTP_STATUS_CODES.UNAUTHORIZED,
  HTTP_STATUS_CODES.FORBIDDEN,
];

type RequestError = Error & { status: number };

// 401 (no stored Google token, or it expired) and 403 (token lacks the Gmail
// settings scope) both mean the user must sign in with Google again.
export const isReconnectError = (error: unknown) =>
  RECONNECT_STATUSES.includes((error as Partial<RequestError>)?.status ?? 0);

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : REQUEST_ERROR;

export const request = async (url: string, init?: RequestInit) => {
  const response = await authFetch(url, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw Object.assign(new Error(body.error ?? REQUEST_ERROR), {
      status: response.status,
    });
  }
  return response;
};

export const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
  body: JSON.stringify(body),
});
