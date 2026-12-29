import { FastifyPluginAsync } from 'fastify';
import {
  FEEDBACK_LIMITS,
  FEEDBACK_SERVICE_ENDPOINT,
  FeedbackPayload,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { sanitizeText } from '@vigilant-broccoli/fastify';
import { insertFeedbackTicket } from '../libs/feedback.db';
import {
  FEEDBACK_RATE_LIMIT,
  feedbackBodySchema,
} from '../libs/feedback.schema';

const ERROR_EMPTY_MESSAGE = 'Message is empty.';

const feedbackRoutes: FastifyPluginAsync = async app => {
  app.post<{ Body: FeedbackPayload }>(
    `/${FEEDBACK_SERVICE_ENDPOINT.FEEDBACK}`,
    {
      bodyLimit: FEEDBACK_LIMITS.BODY_MAX_BYTES,
      schema: { body: feedbackBodySchema },
      config: { rateLimit: FEEDBACK_RATE_LIMIT },
    },
    async (req, reply) => {
      const {
        app: appName,
        type,
        message,
        url,
        userAgent,
        consoleErrors,
      } = req.body;
      const cleanMessage = sanitizeText(
        message,
        FEEDBACK_LIMITS.MESSAGE_MAX_LENGTH,
      );
      if (cleanMessage.length < FEEDBACK_LIMITS.MESSAGE_MIN_LENGTH) {
        return reply
          .code(HTTP_STATUS_CODES.BAD_REQUEST)
          .send({ error: ERROR_EMPTY_MESSAGE });
      }
      const cleanErrors = (consoleErrors ?? [])
        .map(error =>
          sanitizeText(error, FEEDBACK_LIMITS.CONSOLE_ERROR_MAX_LENGTH),
        )
        .filter(Boolean);
      const id = await insertFeedbackTicket({
        app: appName,
        type,
        message: cleanMessage,
        url: sanitizeText(url, FEEDBACK_LIMITS.URL_MAX_LENGTH),
        user_agent: sanitizeText(
          userAgent,
          FEEDBACK_LIMITS.USER_AGENT_MAX_LENGTH,
        ),
        console_errors: cleanErrors.length ? cleanErrors : null,
      });
      return reply.code(HTTP_STATUS_CODES.CREATED).send({ id });
    },
  );
};

export default feedbackRoutes;
