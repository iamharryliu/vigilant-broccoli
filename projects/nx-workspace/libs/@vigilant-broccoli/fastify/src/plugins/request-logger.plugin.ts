import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import { randomUUID } from 'crypto';
import { formatWithOptions, stripVTControlCharacters } from 'util';
import { getClientIp } from '../client-ip';

declare module 'fastify' {
  interface FastifyRequest {
    _loggerStart?: number;
    _loggerRequestId?: string;
    _loggerError?: string;
  }
}

const LOG_LEVEL = {
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
} as const;

const writeLog = (entry: Record<string, unknown>) =>
  console.log(
    JSON.stringify({ timestamp: new Date().toISOString(), ...entry }),
  );

let isConsoleErrorStructured = false;

// The Fly log shipper labels every non-JSON line `level=info` and splits
// multi-line output (an inspected error object) into one Loki line per row, so
// `console.error` calls in routes and libraries (Better Auth) never reach error
// panels. Rewrite them as single-line JSON carrying a real level.
const structureConsoleError = () => {
  if (isConsoleErrorStructured) return;
  isConsoleErrorStructured = true;
  console.error = (...args: unknown[]) => {
    const error = args.find((arg): arg is Error => arg instanceof Error);
    const message = formatWithOptions(
      { breakLength: Infinity, colors: false },
      ...args.filter(arg => arg !== error),
    );
    writeLog({
      level: LOG_LEVEL.ERROR,
      message: stripVTControlCharacters(message),
      error: error && stripVTControlCharacters(error.message),
      stack: error?.stack && stripVTControlCharacters(error.stack),
    });
  };
};

const plugin: FastifyPluginAsync = async app => {
  structureConsoleError();
  app.addHook('onRequest', async req => {
    req._loggerRequestId = randomUUID();
    req._loggerStart = Date.now();
  });
  // Fires for thrown errors only; routes that catch and send their own 5xx log
  // the cause through `console.error`.
  app.addHook('onError', async (req, _reply, error) => {
    req._loggerError = error.message;
  });
  app.addHook('onResponse', async (req, reply) => {
    writeLog({
      level:
        reply.statusCode >= 500
          ? LOG_LEVEL.ERROR
          : reply.statusCode >= 400
            ? LOG_LEVEL.WARN
            : LOG_LEVEL.INFO,
      requestId: req._loggerRequestId,
      // A JSON field, never a Loki label: per-IP streams would explode
      // cardinality. Read it with `| json` and `sum by (ip)`.
      ip: getClientIp(req),
      method: req.method,
      path: req.url,
      // Route template (`/api/tasks/:id`): dashboards group by it, since
      // `path` carries ids and query strings. Undefined on unmatched (404) URLs.
      route: req.routeOptions.url,
      status: reply.statusCode,
      latency_ms: Date.now() - (req._loggerStart ?? Date.now()),
      error: req._loggerError,
    });
  });
};

export const requestLoggerPlugin = fp(plugin);
