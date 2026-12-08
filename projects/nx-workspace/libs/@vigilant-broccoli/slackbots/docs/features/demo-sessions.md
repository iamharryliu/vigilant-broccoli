# Office Presence Demo Sessions

How the browser demo of the Office Presence Slack app runs the real handlers without Slack. The service side (routes, seeding, Fly) is in [demo-deployment.md](../../../../../apps/api/office-presence-service/docs/features/demo-deployment.md).

## Table of Contents

- [How it works](#how-it-works)
- [Behaviour](#behaviour)
- [Nuances](#nuances)

## How it works

- `registerOfficePresenceHandlers` in `office-presence-app.ts` is shared by the Socket Mode app, the HTTP receiver and the demo, so the demo runs the real view builders and action handlers. Its `allowDemoRecipients` option is set only for mock Slack clients; real Slack clients never address seeded `U_DEMO_` members.
- `mock/mock-slack.ts` stands in for Bolt's `App` and Slack's `WebClient`; it records `views.*`, `chat.*` and `conversations.open` calls instead of sending them. Like Slack, block actions carry the `view` they came from (top modal, else Home), which the office-days checkbox handler reads to know which dates it rendered. One instance holds one visitor's home view, modals, messages and group chats.
- `demo/demo-api.ts` (`createDemoApi`) owns a bounded, expiring map of those instances keyed by session id and exposes `state`, `action`, `submit`, `close-modal`, `preview-reminder` and `reset`. Presences, events and settings are not in the session: handlers write them to SQLite as usual.
- `office-presence-service` maps `/demo/<operation>` onto `createDemoApi` with the browser's `X-Demo-Session`; the React UI in `apps/ui/office-presence-ui` renders the returned Slack views. Locally and deployed it is the same service and UI (`pnpm serve:demo office-presence-ui`).
- `demo/demo-seed.ts` seeds the five-member team from `consts/demo-users.const.ts` (ids prefixed `U_DEMO_`) for the current and coming week from a fixed weekly plan, relative to today in the reminder timezone. The mock client's `users.info` has no `tz`, so every seeded user's "today" is that timezone too.

## Behaviour

- Pick a teammate under "Viewing as" to see their Home tab; changes show up for others when you switch.
- Lunch asks, reminder previews and ephemeral notices appear under Messages.
- "Reset demo data" reseeds only seeded rows; the local demo's in-memory database also resets on restart.

## Nuances

- `db.utils.ts` opens its database at import time, so `OFFICE_PRESENCE_DB` must be in the environment before the lib loads. The local demo's `.env.demo` sets `:memory:` so it can never write `state.db`; the hosted service opens a file on the Fly volume instead.
- The Slack views built by the handlers are the source of truth; `office-presence-ui`'s `BlockView`/`ElementView` render only the blocks and elements those views use, so add support there before a view uses a new one.
- Seeded members render as plain-text names (`utils/mention.utils.ts`) in every mode, so a Home view never contains a `<@U_DEMO_*>` mention Slack cannot resolve.
