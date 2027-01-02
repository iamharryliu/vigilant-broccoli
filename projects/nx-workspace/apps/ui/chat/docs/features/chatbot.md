# Chatbot

Private OpenAI chatbot for the owner, a trimmed port of local-manager-next's [chatbot](../../../local-manager-next/docs/features/chatbot.md), gated by Vercel Authentication. The UI, history and streaming hooks come from the shared [chatbot](../../../../../libs/@vigilant-broccoli/chatbot/docs/features/chatbot.md) lib.

## Table of Contents

- [Request flow](#request-flow)
- [Environments](#environments)
- [Configuration](#configuration)
- [Nuances](#nuances)

## Request flow

| Step | Where | What happens |
| --- | --- | --- |
| 1. Edge | Vercel Authentication | Anonymous requests to any path, including `/api/chat`, get a 302 to `vercel.com/sso-api`; `deploy-vercel.ts` enables it on every environment (`privateApp`). |
| 2. Page | `src/app/page.tsx` | Renders `ChatPage`: history sidebar (search, rename, pin, delete) beside `ChatPanel`. |
| 3. Send | `POST /api/chat` | Streams `gpt-4o-mini` (or the model picked in Chat settings) as plain text; the route rejects models outside `CHAT_MODELS`. With the "Knowledge base" switch on (default, remembered in local storage), it first searches the [knowledge base](../../../local-manager-next/docs/features/knowledge-base.md) with the last 2 user messages and adds chunks with similarity of at least 0.3 (up to 5) to the system prompt; a failed search is skipped silently. |
| 4. Speak | `POST /api/text-to-speech` | Each finished reply is proxied to vb-express's text-to-speech endpoint (ElevenLabs) and played as `audio/mpeg` while the "Speak replies" switch is on (default, remembered in local storage). Sending, stopping the stream or switching it off stops playback. The route refuses text over 5,000 characters (`TEXT_TO_SPEECH_MAX_CHARS`). |
| 5. Voice input | Browser, `POST /api/speech-to-text` | The microphone toggle streams the Web Speech API transcript into the input box. Browsers without it record WebM and the route proxies it to vb-express's speech-to-text endpoint. |
| 6. Tasks | `src/lib/task-tools.ts` | Only where `TASKS_OWNER_EMAIL` is set (the PM2 instance), the model gets `add_task`, `remove_task`, `add_home_item`, `remove_home_item` and `list_task_lists` tools. The remove tools match a pending item by exact title (case-insensitive): `remove_task` deletes it, `remove_home_item` archives a pending one-off as Hearth's own delete does, and completed items and recurring tasks are left alone. `add_task` inserts into tasks-next's database-mode tables (`app_tasks`, `app_task_lists`) for that email through the Supabase secret key, so tasks show up at tasks.vigilant-broccoli.app in Database mode. No list goes to the first (main) list; `add_home_item` instead inserts a one-off task into the owner's Hearth home (`home_recurring_tasks`, list `grocery`, `kitchen-tasks` or `home-tasks`), into the home named in the request, else `HEARTH_DEFAULT_HOME` (set in `ecosystem.config.js`; exact name match first). Homes are the email's auth user's owned and accepted ones; a named list is matched by title, case-insensitively, and an unknown name is reported back to the model instead of creating a list. |
| 7. Store | Browser local storage | Chats, current chat, sidebar state, model and switches persist per browser. |

## Environments

| Environment | Vercel project | Host |
| --- | --- | --- |
| Local | — | `pnpm nx serve chat`, or `pnpm nx run chat:pm2:start` for `chat.vigilant-broccoli.internal` (port 1341) |
| Production | `production-chat` | `chat.harryliu.dev` |
| Staging | `staging-chat` | `staging-chat.harryliu.dev` |

## Configuration

| Variable | Source |
| --- | --- |
| `VB_EXPRESS_URL` | The deploy environment, set by `deploy-vercel.ts` to that environment's `vb-express` on Fly. |
| `VB_EXPRESS_API_KEY` | Vault's speech-only `VB_EXPRESS_API_KEY_CHAT`, remapped by `deploy-vercel.ts` `secretAliases` and the `serve` target's `fetch-secrets.ts --map-required`; a missing scoped key fails the deploy or serve instead of using the admin `VB_EXPRESS_API_KEY`. |
| `OPENAI_API_KEY` | Vault. |
| `SUPABASE_SECRET_KEY` | Vault. |

## Nuances

- Not carried over from local-manager-next: Google Calendar/Tasks slash commands, plan suggestions.
- The speech routes proxy vb-express with its shared API key, as local-manager-next does, so chat holds no ElevenLabs key; vb-express has no per-user identity and Vercel Authentication is the only per-user gate. The 5,000-character text-to-speech cap is enforced here, not in vb-express. `useSpeechToText` has no endpoint option and always posts to `/api/speech-to-text`, so that route must keep its path.
- The knowledge base is read-only here: upload and index files in local-manager-next. `src/lib/knowledge-base.ts` duplicates only the search half of local-manager-next's `src/lib/knowledge-base.ts`; embedding model and dimensions must stay in sync with it and the `vector(512)` column.
- History is capped at 20 messages sent per request and 50 saved chats, as in local-manager-next; it is never synced between browsers.
- The task tools write to the Supabase tables, not Google Tasks, so tasks appear only while tasks.vigilant-broccoli.app is in Database mode. `TASKS_OWNER_EMAIL` is set in `ecosystem.config.js`, not `.env.example`, because it is not a secret and must stay unset on Vercel. The local host needs `chat.vigilant-broccoli.internal` in `/etc/hosts` (`infrastructure/local/hosts`).
