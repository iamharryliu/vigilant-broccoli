import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import {
  HTTP_METHOD,
  HTTP_STATUS_CODES,
  RENDERED_AT_FIELD_NAME,
  SUBMITTED_AT_FIELD_NAME,
} from '@vigilant-broccoli/common-js';
import { logger } from '@vigilant-broccoli/common-node';
import { getClientIp } from '../client-ip';

const DEFAULT_MIN_SUBMIT_TIME_MS = 3000;
const ERROR_TOO_FAST = 'Submitted too quickly.';

type MinSubmitTimeOptions = { minMs?: number };

// Bots post a form the moment it loads; a person needs a few seconds to type.
// Rejects bodies whose submittedAt - renderedAt is missing or below minMs.
export const createMinSubmitTimePlugin = ({
  minMs = DEFAULT_MIN_SUBMIT_TIME_MS,
}: MinSubmitTimeOptions = {}) => {
  const plugin: FastifyPluginAsync = async app => {
    app.addHook('preHandler', async (req, reply) => {
      if (req.method === HTTP_METHOD.GET) return;
      const body = (req.body || {}) as Record<string, unknown>;
      const renderedAt = Number(body[RENDERED_AT_FIELD_NAME]);
      const submittedAt = Number(body[SUBMITTED_AT_FIELD_NAME]);
      const elapsed = submittedAt - renderedAt;
      if (Number.isFinite(elapsed) && elapsed >= minMs) return;
      logger.warn(
        `Rejected ${req.method} ${req.url} from ip ${getClientIp(req)}: submitted ${elapsed}ms after render, under ${minMs}ms.`,
      );
      return reply
        .code(HTTP_STATUS_CODES.BAD_REQUEST)
        .send({ error: ERROR_TOO_FAST });
    });
  };
  return fp(plugin);
};
