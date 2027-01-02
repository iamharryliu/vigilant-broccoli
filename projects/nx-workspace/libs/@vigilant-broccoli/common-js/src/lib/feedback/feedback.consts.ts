import { HONEYPOT_FIELD_NAME } from '../honeypot/honeypot.consts';
import {
  RENDERED_AT_FIELD_NAME,
  SUBMITTED_AT_FIELD_NAME,
  TURNSTILE_TOKEN_FIELD_NAME,
} from '../anti-spam/anti-spam.consts';

export const FEEDBACK_SERVICE_ENDPOINT = {
  FEEDBACK: 'feedback',
};

export const FEEDBACK_TYPE = {
  BUG: 'bug',
  UI: 'ui',
  IDEA: 'idea',
} as const;

export type FeedbackType = (typeof FEEDBACK_TYPE)[keyof typeof FEEDBACK_TYPE];

// The app allowlist: feedback-service rejects any other `app` value.
export const FEEDBACK_APP = {
  HEARTH: 'hearth',
  JOB_HUNT: 'job-hunt-next',
  LOCAL_MANAGER: 'local-manager-next',
  MOBILE_MANAGER: 'mobile-manager-next',
} as const;

export type FeedbackApp = (typeof FEEDBACK_APP)[keyof typeof FEEDBACK_APP];

// `feedback_tickets.status` is free text, so readers must tolerate other values.
export const FEEDBACK_STATUS = {
  OPEN: 'open',
  TRIAGED: 'triaged',
  IN_PROGRESS: 'in_progress',
  CLOSED: 'closed',
} as const;

export type FeedbackStatus =
  (typeof FEEDBACK_STATUS)[keyof typeof FEEDBACK_STATUS];

export const FEEDBACK_LIMITS = {
  MESSAGE_MIN_LENGTH: 3,
  MESSAGE_MAX_LENGTH: 4000,
  URL_MAX_LENGTH: 2048,
  USER_AGENT_MAX_LENGTH: 512,
  CONSOLE_ERRORS_MAX_COUNT: 20,
  CONSOLE_ERROR_MAX_LENGTH: 1000,
  BODY_MAX_BYTES: 64 * 1024,
};

export type FeedbackPayload = {
  app: FeedbackApp;
  type: FeedbackType;
  message: string;
  url: string;
  userAgent: string;
  consoleErrors?: string[];
  [HONEYPOT_FIELD_NAME]?: string;
  [RENDERED_AT_FIELD_NAME]: number;
  [SUBMITTED_AT_FIELD_NAME]: number;
  [TURNSTILE_TOKEN_FIELD_NAME]?: string;
};
