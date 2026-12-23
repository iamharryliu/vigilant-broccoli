import {
  FEEDBACK_LIMITS,
  FEEDBACK_SERVICE_ENDPOINT,
} from '@vigilant-broccoli/common-js';
import { createSwaggerSpec } from '@vigilant-broccoli/fastify';
import { FEEDBACK_RATE_LIMIT, feedbackBodySchema } from './feedback.schema';

const SERVICE_TITLE = 'feedback-service';
const SERVICE_DESCRIPTION =
  'Public bug, UI and idea ticket intake for the in-app feedback dialog. No API key; protected by the anti-spam pattern (rate limit, honeypot, minimum time-to-submit, size limits, app allowlist and optional Turnstile).';

export const swaggerSpec = createSwaggerSpec({
  title: SERVICE_TITLE,
  description: SERVICE_DESCRIPTION,
  paths: {
    '/': {
      get: {
        summary: 'Health check',
        responses: { '200': { description: 'Service name and docs link' } },
      },
    },
    [`/${FEEDBACK_SERVICE_ENDPOINT.FEEDBACK}`]: {
      post: {
        summary: 'Submit a feedback ticket',
        description: `Stores a ticket with status open. Limited to ${FEEDBACK_RATE_LIMIT.max} requests per ${FEEDBACK_RATE_LIMIT.timeWindow} per client IP, and to browsers on the allowed app origins.`,
        requestBody: {
          required: true,
          content: { 'application/json': { schema: feedbackBodySchema } },
        },
        responses: {
          '201': {
            description: 'Ticket stored',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { id: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
          '400': {
            description:
              'Invalid body, unknown app, empty message or submitted too quickly',
          },
          '403': {
            description: 'Honeypot filled or Turnstile verification failed',
          },
          '413': {
            description: `Body over ${FEEDBACK_LIMITS.BODY_MAX_BYTES} bytes`,
          },
          '429': { description: 'Rate limit exceeded' },
        },
      },
    },
  },
});
