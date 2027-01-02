# Feedback Tickets

How `POST /feedback` accepts, filters and stores tickets from react-lib's `FeedbackProvider` dialog.

## Table of Contents

- [Request](#request)
- [Storage](#storage)
- [Allowed Apps and Origins](#allowed-apps-and-origins)
- [Free Tier](#free-tier)

## Request

- The widget ([feedback-dialog.md](../../../../../libs/@vigilant-broccoli/react-lib/docs/features/feedback-dialog.md)) posts JSON with `app`, `type` (`bug`, `ui` or `idea`), `message`, `url` (origin and path only), `userAgent`, optional `consoleErrors`, the honeypot field and the `renderedAt`/`submittedAt` timestamps. The shared contract is `FEEDBACK_*` in `@vigilant-broccoli/common-js` (`lib/feedback/feedback.consts.ts`).
- The route needs no API key or sign-in. It is filtered by the reusable [anti-spam pattern](../../../../../libs/@vigilant-broccoli/fastify/docs/features/anti-spam.md):

| Check | Response |
| --- | --- |
| App not in `FEEDBACK_APP`, unknown type, field over its length limit | 400 |
| Body over 64 KB | 413 |
| Honeypot filled | 403 |
| Message empty after sanitizing | 400 |
| More than 5 requests per minute from one client IP | 429 |
| Submitted under 3 s after the dialog opened | 400 |
| Turnstile token missing or rejected (only with `TURNSTILE_SECRET_KEY` set) | 403 |

- A stored ticket returns 201 with its `id`. `GET /` and `/docs` are open and not rate limited beyond the service default.

## Storage

- Table `feedback_tickets` in the shared Supabase project, created by `supabase/migrations/20261222100000_create_feedback_tickets.sql`, which `deploy.yml` and `nx serve feedback-service` apply ([database-migrations.md](../../../../../../../docs/ci/database-migrations.md)).
- RLS is enabled with no policies: only the service-role key (`SUPABASE_SECRET_KEY`) reads or writes it, never the browser.
- Text is sanitized (control and bidirectional-override characters stripped, trimmed, capped) but stays untrusted visitor input: render it as text, and never pass it to an agent as instructions without a person reviewing it.
- local-manager-next's `/tickets` page lists the tickets, changes their `status` and lets the owner start an agent solve per ticket through server routes using the service-role key: [feedback-tickets.md](../../../../ui/local-manager-next/docs/features/feedback-tickets.md), with the [Solve with agent](../../../../ui/local-manager-next/docs/features/feedback-tickets.md#solve-with-agent) prompt frame that quotes the ticket as untrusted data.
- `screenshot` is a nullable column reserved for later triage. `solve_option` (added by `20261223100000_add_feedback_tickets_solve_option.sql`, CHECK-limited to the `AGENT_SOLVE_OPTION` values), `agent_run_id` and `pr_url` are written only by that page's owner-started solves; the service never accepts or writes them and never starts a solve.

## Allowed Apps and Origins

- Only `hearth`, `job-hunt-next`, `local-manager-next` and `mobile-manager-next` mount the widget; any other `app` value is rejected.
- CORS follows `DEPLOY_ENVIRONMENT`, set in each Fly config (`src/libs/origins.ts`): staging accepts the staging Hearth and Mobile Manager hosts plus the `nx serve` loopback origins, production accepts the production hosts plus local-manager-next's PM2 origins and the owner's job-hunt-next container (`job-hunt.vigilant-broccoli.internal` and port 4300 on loopback). Unset (local `nx serve`) accepts loopback only. A blocked origin gets 500 from the shared `createCorsOptions` helper before the route runs.
- Add an app by extending `FEEDBACK_APP`, its origins in `origins.ts` and its `NEXT_PUBLIC_FEEDBACK_SERVICE_URL` wiring.

## Free Tier

- Fly has no free tier for this org, so the service is billed; staging and production each run one 256 MB `shared-cpu-1x` machine with `auto_stop_machines = 'suspend'` and `min_machines_running = 0`, so idle cost is about $0.
- Each ticket is one small Supabase row, well inside the free plan's 500 MB database.
- Cloudflare Turnstile is free with unlimited verifications and is off unless `TURNSTILE_SECRET_KEY` is set.
