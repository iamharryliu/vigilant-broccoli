# Demo Mode

`pnpm serve:demo local-manager-next` runs the dashboard on fictional sample data with no Vault, Supabase migrations, Google, GitHub, VB Express or socket server. It loads `.env.demo`, which sets `NEXT_PUBLIC_LOCAL_MANAGER_DEMO=true`, and still runs the `generate-agentic-workflows` codegen, which reads only repo files.

There is no public deploy yet: the app imports private libs and the owner's quick links, so a public bundle would leak them (TODO `a585e4`).

- `IS_DEMO` (`libs/demo/demo-mode.ts`) is read as a literal so Next inlines it into the server and browser bundles. `next.config.js` reads the same variable, since CommonJS config cannot import it.
- Auth: `libs/auth.ts` swaps `createSupabaseAuth` for `createDemoAuth` (`libs/demo/demo-auth.ts`), a fixed session for Alex Rivera (`DEMO_USER`) that never contacts Supabase or Google. `src/lib/supabase.ts` returns a realtime stand-in (`libs/demo/fake-realtime.ts`) whose channels report `SUBSCRIBED` and send nowhere.
- API: `next.config.js` adds a `beforeFiles` rewrite from every `/api/*` path to `src/app/api/demo/[...path]/route.ts`, so no real route handler runs; outside demo mode that route returns 404. It is a rewrite, not a `proxy.ts`, so the normal app keeps no proxy in front of its uploads. The zone rewrites are dropped.
- `libs/demo/demo-api.ts` answers from `libs/demo/seed.ts`: tasks and task lists (the e2e mock store, `libs/demo/task-store.ts`, also used by `e2e/mocks/routes.ts`), notepad, kanban boards (`/api/kanban-board`, demo only), event calendars, calendar events, weather, background tasks, newspaper items (one subscribed, one not), TODO rows, API keys, CMS and Knowledge Base files, and a canned `/api/chat` reply. Any other path or method answers 403 with `DEMO_DISABLED_MESSAGE`, which the UI shows as its usual error toast.
- Writes to tasks, task lists, notepad and kanban change server memory, shared by every visitor and reset on restart. Everything else that writes, sends, syncs, uploads, scrapes, speaks or calls an LLM is disabled.
- Home and Kanban render `GoogleTasksComponent` and `KanbanBoards` on the seeded `/api/tasks*` routes instead of framing the hosted tasks-next; the Calendar tab shows a seeded agenda instead of the Google Calendar embed; the weather card shows the seeded snapshot instead of framing weather-next. Quick links keep only the app's own routes plus two fictional phone numbers (`DEMO_JOURNAL_CONTACTS`). The deploy toast stream is off.
- A fixed banner (`src/app/components/demo-banner.component.tsx`) says the data is sample data.
- Dev Dashboard's Text Tools tab still frames the public static text-tools site, which has no backend.

## Unavailable in the demo

These show a "not available in the demo" notice (`src/app/components/demo-unavailable.component.tsx`), because their whole purpose is a local service, local hardware, live monitoring or GitHub admin.

| Page or tab | Why |
| --- | --- |
| Dev Dashboard → Cloud Services | Frames the cloud-services-next zone under PM2. |
| Dev Dashboard → Feature Sandbox | Exercises live storage, Stripe, the socket server, LLMs, speech and the Gmail signature push ([email-signatures.md](./email-signatures.md)). |
| Dev Dashboard → Local | Frames the local-services-next zone under PM2, which reads this computer's services, LAN and live connections. |
| Dev Dashboard → Team Management | Changes real GitHub organization teams. |
| Docs | Frames the docs-md container on the local k3s cluster. |
| GitHub Manager (`/github-manager/*`) | Changes real GitHub organization teams and members. |
| Hardware | Reads an Arduino over Web Serial. |
| Home → Language tab | Calls the LLM and text-to-speech services. |
| Job Hunt | Frames the job-hunt-next container on the local cluster. |
| Music | Frames the music-next zone under PM2. |
| Network Audit | Frames the NetAlertX container scanning the LAN. |
| Status | Frames the live Upptime page. |

Adding a route the demo should show means a `ROUTES` entry in `libs/demo/demo-api.ts` with seed data in `libs/demo/seed.ts`; a new page that only makes sense against local services gets a `DEMO_UNAVAILABLE_ROUTES` entry instead.
