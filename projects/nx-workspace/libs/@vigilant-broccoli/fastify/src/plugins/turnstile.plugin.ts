import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import {
  HTTP_HEADERS,
  HTTP_METHOD,
  HTTP_STATUS_CODES,
  TURNSTILE_TOKEN_FIELD_NAME,
} from '@vigilant-broccoli/common-js';
import { logger } from '@vigilant-broccoli/common-node';
import { getClientIp } from '../client-ip';

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

type TurnstileVerifyResponse = { success: boolean };

// Cloudflare Turnstile is opt-in: without a secret key the plugin registers no
// hook, so a service never depends on Cloudflare unless it is configured.
export const createTurnstilePlugin = (secretKey?: string) => {
  const plugin: FastifyPluginAsync = async app => {
    if (!secretKey) return;
    app.addHook('preHandler', async (req, reply) => {
      if (req.method === HTTP_METHOD.GET) return;
      const body = (req.body || {}) as Record<string, unknown>;
      const token = body[TURNSTILE_TOKEN_FIELD_NAME];
      if (typeof token === 'string' && token) {
        const response = await fetch(TURNSTILE_VERIFY_URL, {
          method: HTTP_METHOD.POST,
          headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
          body: JSON.stringify({
            secret: secretKey,
            response: token,
            remoteip: getClientIp(req),
          }),
        });
        const { success } = (await response.json()) as TurnstileVerifyResponse;
        if (success) return;
      }
      logger.warn(
        `Rejected ${req.method} ${req.url} from ip ${getClientIp(req)}: Turnstile verification failed.`,
      );
      return reply.code(HTTP_STATUS_CODES.FORBIDDEN).send();
    });
  };
  return fp(plugin);
};
