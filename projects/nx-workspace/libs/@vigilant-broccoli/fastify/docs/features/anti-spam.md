# Anti-Spam

The reusable layers for a public, unauthenticated form endpoint; `feedback-service` is the reference consumer.

## Table of Contents

- [Layers](#layers)
- [Wiring](#wiring)
- [Client Side](#client-side)
- [Nuances](#nuances)

## Layers

| Layer | Provided by | Rejects with |
| --- | --- | --- |
| App or tenant allowlist | An `enum` in the route's body schema | 400 |
| Browser origin allowlist | `createCorsOptions(origins)` | 500 (blocked before the handler) |
| Field size limits | `maxLength`/`maxItems` in the body schema | 400 |
| Honeypot | `honeypotPlugin` (field `HONEYPOT_FIELD_NAME`) | 403 |
| Input sanitization | `sanitizeText(value, maxLength)` in the handler | stores the cleaned text |
| Minimum time-to-submit | `createMinSubmitTimePlugin({ minMs })` (default 3000 ms) | 400 |
| Per-IP rate limit | `createRateLimitPlugin()` at the root plus a route `config.rateLimit` override | 429 |
| Request body limit | Route `bodyLimit` | 413 |
| Turnstile (optional) | `createTurnstilePlugin(secretKey)` | 403 |

## Wiring

Register the hook plugins inside one scope so they guard only the public routes, in cheapest-first order; Turnstile goes last because it makes a network call:

```ts
await app.register(cors, createCorsOptions(ALLOWED_ORIGINS));
await app.register(createRateLimitPlugin());
await app.register(async scope => {
  await scope.register(honeypotPlugin);
  await scope.register(createMinSubmitTimePlugin());
  await scope.register(
    createTurnstilePlugin(getEnvironmentVariable('TURNSTILE_SECRET_KEY')),
  );
  await scope.register(routes);
});
```

Give the route a `bodyLimit`, a body `schema` with `additionalProperties: false`, an `enum` allowlist and length caps, and `config: { rateLimit: { max, timeWindow } }` for a limit tighter than the service default (300 per minute). Run every stored string through `sanitizeText`.

## Client Side

- Render react-lib's `HoneypotField` and send its value under `HONEYPOT_FIELD_NAME`.
- Send `RENDERED_AT_FIELD_NAME` (when the form opened) and `SUBMITTED_AT_FIELD_NAME` (on submit), both `Date.now()` from the browser. The plugin compares the two client timestamps, so clock skew against the server does not matter.
- With Turnstile on, render the Cloudflare widget with the matching site key and send its token as `TURNSTILE_TOKEN_FIELD_NAME`; `FeedbackProvider` does this when given `turnstileSiteKey`.

## Nuances

- Each layer only raises the cost of abuse: the honeypot and timestamps stop naive scripts, a determined client can forge them, and the rate limit is the backstop.
- `@fastify/rate-limit` can be registered once per instance (it decorates the instance), so per-route limits go through `config.rateLimit`, not a second `createRateLimitPlugin` in the scope.
- Turnstile is off when the secret is unset: no hook is added and no Cloudflare call is made, so it is never mandatory. Its siteverify call is free.
- The rate limit keys on `Fly-Client-IP` (`getClientIp`), so behind another proxy every caller shares one bucket.
- `sanitizeText` output is not HTML-safe; render stored text as text.
