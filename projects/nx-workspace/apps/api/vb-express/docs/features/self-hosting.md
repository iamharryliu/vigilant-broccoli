# Self-Hosting

Run vb-express from the `iamharryliu/vb-express` image, and what each route group needs.

## Table of Contents

- [Run from Registry](#run-from-registry)
- [Environment Variables](#environment-variables)
- [Route Dependencies](#route-dependencies)
- [Auth Database](#auth-database)
- [Seeded API Keys](#seeded-api-keys)
- [Supabase Table](#supabase-table)
- [Nuances](#nuances)

## Run from Registry

The `deploy-container` target in `project.json` builds and pushes the image (`linux/amd64`). It starts with no third-party credentials; routes whose dependencies are unset fail when called.

```
docker run --platform linux/amd64 \
  -p 3000:3000 \
  -e DATABASE_URL=postgres://<user>:<password>@<host>:5432/<db> \
  -e BETTER_AUTH_SECRET=<random 32+ characters> \
  -e VB_EXPRESS_API_KEY=<key> \
  iamharryliu/vb-express:latest
```

The container is stateless and runs as a non-root user; users, sessions and API keys live in Postgres (see [Auth Database](#auth-database)).

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `BETTER_AUTH_SECRET` | Session signing and OAuth token encryption secret. Required in production; changing it signs every user out and invalidates stored Google tokens. |
| `CARTESIA_API_KEY` | Cartesia text-to-speech: `POST /api/text-to-speech` with `provider: 'cartesia'`, `GET /api/text-to-speech/voices`, and the fallback when ElevenLabs reports its quota exhausted. Optional `CARTESIA_VOICE_ID` overrides the voice. |
| `CONTACT_FORM_RECIPIENT` | Address that receives `POST /contact/send-message` messages. Unset, messages go to the maintainer's address. |
| `CONTACT_FORM_SENDER` | `From` header for contact-form email, e.g. `Me <noreply@example.com>`. |
| `DATABASE_URL` | Postgres connection string for the auth tables. On Neon, use the direct host, not the `-pooler` one: the pool sets `search_path` per connection, which Neon's pooler rejects. |
| `ELEVENLABS_API_KEY` | Speech-to-text, text-to-speech and voice list. |
| `EMAIL_SERVICE_URL` | Base URL of an email-service instance, for contact forms and `/api/messaging` email. |
| `GOOGLE_AUTH_PROVIDER_CLIENT_ID`, `GOOGLE_AUTH_PROVIDER_CLIENT_SECRET` | Google sign-in and Google Tasks access. |
| `LLM_SERVICE_URL` | Base URL of an llm-service instance. |
| `RECAPTCHA_V3_SECRET_KEY` | Verifies the contact form's reCAPTCHA token. |
| `SHARED_APP_TOKEN` | API key sent to email-service, llm-service and bucket-service. |
| `STORAGE_SERVICE_URL` | Base URL of a bucket-service instance. |
| `SUPABASE_SECRET_KEY`, `SUPABASE_URL` | Supabase project for public event calendars. `SUPABASE_URL` defaults to the maintainer's project. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | SMS through `/api/messaging`. |
| `VB_EXPRESS_API_KEY` | Admin key: seeds `legacy-shared` with every service permission, so `/api/*` is usable before any user signs in, and is the only credential `/api/admin/api-keys` accepts. |
| `VB_EXPRESS_API_KEY_CHAT`, `VB_EXPRESS_API_KEY_DOCS_MD`, `VB_EXPRESS_API_KEY_HEARTH`, `VB_EXPRESS_API_KEY_MOBILE_MANAGER` | Optional per-app keys seeded with only that app's services; see [Seeded API Keys](#seeded-api-keys). |

## Route Dependencies

| Routes | Needs |
| --- | --- |
| `/api/auth/*`, `/api/admin/api-keys` | Postgres; Google sign-in needs OAuth. |
| `/api/public/photography/*`, `/api/storage` | bucket-service |
| `/api/calendar`, `/api/chat`, `/api/llm`, `/api/price-tracker`, `/api/recipe`, `/api/tasks/parse-image`, `/api/voice-list`, `/api/where-is` | llm-service |
| `/api/messaging`, `POST /contact/send-message` | email-service, Twilio, reCAPTCHA (contact form only) |
| `/api/public/event-calendars` | Supabase |
| `/api/speech-to-text`, `/api/text-to-speech`, `/api/voice-list` | ElevenLabs; Cartesia for `provider: 'cartesia'`, `/api/text-to-speech/voices` and the quota fallback |
| `/api/tasks` | Google OAuth with the Tasks scope |

The full contract is served at `/docs`. The ElevenLabs free tier allows 10,000 characters per month; the `cron-check-elevenlabs-quota` workflow emails when usage reaches 80% and again when it is exhausted.

## Auth Database

Better Auth's `user`, `session`, `account`, `verification` and `apikey` tables live in the `vb_express_auth` schema, which every pooled connection sets as its `search_path`. Google access and refresh tokens in `account` are encrypted with `BETTER_AUTH_SECRET`; API keys are stored hashed. The app does not create them at boot: apply `neon/migrations/*.sql` first (the repo's `scripts/migrate.ts --database-url-env=DATABASE_URL` does this on deploy and `nx serve`). A Better Auth or `@better-auth/api-key` upgrade that adds columns needs a new migration; generate its SQL with Better Auth's `getMigrations(...).compileMigrations()` against a database already at the current schema.

## Seeded API Keys

`syncSeededApiKeys` (`src/libs/api-key-seed.ts`) runs at boot over `SEEDED_API_KEYS`. For each entry whose env var is set it finds the DB key by hash, else by name (rewriting its hash), else creates it, and resets its permissions to the declared services. An unset env var is skipped, so boot never fails on a missing secret.

| Key name | Env var | Services | Client |
| --- | --- | --- | --- |
| `chat` | `VB_EXPRESS_API_KEY_CHAT` | `speech-to-text`, `text-to-speech` | chat |
| `docs-md` | `VB_EXPRESS_API_KEY_DOCS_MD` | `llm` | docs-md editable server |
| `hearth` | `VB_EXPRESS_API_KEY_HEARTH` | `llm`, `messaging`, `price-tracker`, `storage`, `where-is` | hearth |
| `legacy-shared` | `VB_EXPRESS_API_KEY` | every service, plus the admin routes | local-manager-next |
| `mobile-manager` | `VB_EXPRESS_API_KEY_MOBILE_MANAGER` | `calendar`, `llm`, `speech-to-text`, `tasks`, `text-to-speech` | mobile-manager-next |

Every client still reads `VB_EXPRESS_API_KEY`; its deploy and local serve remap its own Vault key onto that name (`secretAliases` in `scripts/deploy-vercel.ts`, `--map-required VB_EXPRESS_API_KEY_<APP>:VB_EXPRESS_API_KEY` on `scripts/fetch-secrets.ts`). A missing or empty per-app key fails the deploy or serve rather than shipping the admin key.

A client calling a service outside its list gets 401. When a client starts calling a new service, add it to the entry's `services`; the next boot widens the key.

Rollout of a new entry: merge, then run the `rotate-secrets` workflow, which writes the value to Vault (`ROTATE_KEYS` in `scripts/rotate-vault-secrets.ts`) and redeploys staging then production, so vb-express seeds the key and the client receives it. Until the var is in Vault the remap warns and falls back to the admin `VB_EXPRESS_API_KEY`, so the client keeps working with the all-service key.

## Supabase Table

`GET /api/public/event-calendars` reads `event_calendars` with columns `id`, `name`, `google_calendar_id`, `is_public` and `created_at`, and returns only rows where `is_public` is true.

## Nuances

- CORS and better-auth's trusted origins are a fixed list in `src/main.ts` and `src/auth.ts`, so browser clients on other origins are blocked. Server-to-server calls are unaffected.
- Every seeded key is owned by a hardcoded account email in `src/libs/api-key-seed.ts`; the account is created if missing.
