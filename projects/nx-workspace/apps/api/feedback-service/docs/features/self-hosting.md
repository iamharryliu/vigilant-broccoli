# Self-Hosting

Run the feedback ticket intake from the `iamharryliu/feedback-service` image.

## Table of Contents

- [Run from Registry](#run-from-registry)
- [Environment Variables](#environment-variables)
- [Nuances](#nuances)

## Run from Registry

The image is `linux/amd64` and listens on port 3000. It writes to a `feedback_tickets` table; create it with [the migration](../../supabase/migrations/20261222100000_create_feedback_tickets.sql) first.

```
docker run --platform linux/amd64 \
  -p 3000:3000 \
  -e SUPABASE_URL=https://<project>.supabase.co \
  -e SUPABASE_SECRET_KEY=<service-role key> \
  iamharryliu/feedback-service:latest
```

Post tickets to `POST /feedback`; the request contract and anti-spam responses are in [feedback-tickets.md](./feedback-tickets.md) and the API reference is at `/docs`.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DEPLOY_ENVIRONMENT` | No | `staging` or `production` selects that environment's CORS origins; unset allows only `localhost:3000` and `127.0.0.1:3000`. |
| `HOST`, `PORT` | No | Listen address; the image sets `0.0.0.0` and `3000`. |
| `SUPABASE_SECRET_KEY` | Yes | Service-role key used to insert tickets. |
| `SUPABASE_URL` | No | Supabase project URL; defaults to this repo's project. |
| `TURNSTILE_SECRET_KEY` | No | When set, every submission must carry a valid Cloudflare Turnstile token. |

## Nuances

- The allowed browser origins and apps are compiled in (`src/libs/origins.ts`, `FEEDBACK_APP`), so a self-hosted copy serving other apps needs a rebuild.
- With `SUPABASE_SECRET_KEY` unset the service boots, but every accepted ticket returns 500.
