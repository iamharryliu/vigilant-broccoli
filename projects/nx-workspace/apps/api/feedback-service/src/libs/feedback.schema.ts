import {
  FEEDBACK_APP,
  FEEDBACK_LIMITS,
  FEEDBACK_TYPE,
  HONEYPOT_FIELD_NAME,
  RENDERED_AT_FIELD_NAME,
  SUBMITTED_AT_FIELD_NAME,
  TURNSTILE_TOKEN_FIELD_NAME,
} from '@vigilant-broccoli/common-js';

const HONEYPOT_MAX_LENGTH = 200;
const TURNSTILE_TOKEN_MAX_LENGTH = 2048;

// Tighter than the service-wide default: a person files a handful of tickets,
// so anything faster is a script.
export const FEEDBACK_RATE_LIMIT = { max: 5, timeWindow: '1 minute' };

// Shared by route validation and the OpenAPI spec so the two cannot drift.
export const feedbackBodySchema = {
  type: 'object',
  required: [
    'app',
    'type',
    'message',
    'url',
    'userAgent',
    RENDERED_AT_FIELD_NAME,
    SUBMITTED_AT_FIELD_NAME,
  ],
  additionalProperties: false,
  properties: {
    app: { type: 'string', enum: Object.values(FEEDBACK_APP) },
    type: { type: 'string', enum: Object.values(FEEDBACK_TYPE) },
    message: {
      type: 'string',
      minLength: FEEDBACK_LIMITS.MESSAGE_MIN_LENGTH,
      maxLength: FEEDBACK_LIMITS.MESSAGE_MAX_LENGTH,
    },
    url: { type: 'string', maxLength: FEEDBACK_LIMITS.URL_MAX_LENGTH },
    userAgent: {
      type: 'string',
      maxLength: FEEDBACK_LIMITS.USER_AGENT_MAX_LENGTH,
    },
    consoleErrors: {
      type: 'array',
      maxItems: FEEDBACK_LIMITS.CONSOLE_ERRORS_MAX_COUNT,
      items: {
        type: 'string',
        maxLength: FEEDBACK_LIMITS.CONSOLE_ERROR_MAX_LENGTH,
      },
    },
    [HONEYPOT_FIELD_NAME]: {
      type: 'string',
      maxLength: HONEYPOT_MAX_LENGTH,
      description: 'Honeypot; must be empty',
    },
    [RENDERED_AT_FIELD_NAME]: {
      type: 'number',
      description: 'Client time (ms since epoch) the form rendered',
    },
    [SUBMITTED_AT_FIELD_NAME]: {
      type: 'number',
      description: 'Client time (ms since epoch) the form was submitted',
    },
    [TURNSTILE_TOKEN_FIELD_NAME]: {
      type: 'string',
      maxLength: TURNSTILE_TOKEN_MAX_LENGTH,
      description:
        'Cloudflare Turnstile token; required only when the service sets TURNSTILE_SECRET_KEY',
    },
  },
} as const;
