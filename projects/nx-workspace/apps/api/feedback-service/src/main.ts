import Fastify from 'fastify';
import cors from '@fastify/cors';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import {
  createCorsOptions,
  createDocsPlugin,
  createMinSubmitTimePlugin,
  createRateLimitPlugin,
  createTurnstilePlugin,
  DOCS_PATH,
  honeypotPlugin,
  requestLoggerPlugin,
} from '@vigilant-broccoli/fastify';
import feedbackRoutes from './routes/feedback';
import { getAllowedOrigins } from './libs/origins';
import { swaggerSpec } from './libs/swagger';

const SERVICE_NAME = 'feedback-service';

const APP_PORT = Number(getEnvironmentVariable('PORT') || 3001);
const APP_HOST = getEnvironmentVariable('HOST') || '127.0.0.1';
const ALLOWED_ORIGINS = getAllowedOrigins(
  getEnvironmentVariable('DEPLOY_ENVIRONMENT'),
);
const TURNSTILE_SECRET_KEY = getEnvironmentVariable('TURNSTILE_SECRET_KEY');

const buildApp = async () => {
  const app = Fastify({ logger: false });

  await app.register(cors, createCorsOptions(ALLOWED_ORIGINS));
  await app.register(createRateLimitPlugin());
  await app.register(requestLoggerPlugin);
  await app.register(createDocsPlugin(swaggerSpec, SERVICE_NAME));

  app.get('/', async () => ({ service: SERVICE_NAME, docs: DOCS_PATH }));

  await app.register(async scope => {
    await scope.register(honeypotPlugin);
    await scope.register(createMinSubmitTimePlugin());
    await scope.register(createTurnstilePlugin(TURNSTILE_SECRET_KEY));
    await scope.register(feedbackRoutes);
  });

  return app;
};

const start = async () => {
  const app = await buildApp();
  await app.listen({ port: APP_PORT, host: APP_HOST });
  console.log('');
  console.log(`Server running at http://${APP_HOST}:${APP_PORT}`);
  console.log('Ctrl-c to stop');
  console.log('');
};

start();
