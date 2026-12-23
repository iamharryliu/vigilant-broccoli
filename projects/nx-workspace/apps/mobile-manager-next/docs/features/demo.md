# Demo Mode

`pnpm serve:demo mobile-manager-next` runs the app on bundled fictional data with no Vault, Supabase, Google, VB Express or speech vendor. It loads `.env.demo`, which sets `NEXT_PUBLIC_MOBILE_MANAGER_DEMO=true`.

There is no public demo deploy yet: the client bundle still imports the owner's private calendar IDs, quick links and app URLs whatever the flag, so a public build would leak them. TODO `9315dc` tracks the increments for a `deploy:demo` target.

- `IS_DEMO` (`libs/demo/demo-mode.ts`) is read as a literal so Next inlines it into the server and browser bundles.
- `libs/supabase.ts` returns `libs/demo/fake-supabase.ts` instead of a Supabase client: every page load starts signed in as Alex Rivera, Sign out goes to `/login`, and its Google button returns home signed in. Realtime channels report `SUBSCRIBED` but broadcast nothing.
- In demo mode `next.config.js` adds a `beforeFiles` rewrite of every `/api/*` path to `/api/demo/*`, so `src/app/api/demo/[...path]/route.ts` answers it from `libs/demo/demo-api.ts` and the real route modules and their clients never load. The handler accepts only the demo bearer token and returns 404 for a route it does not know. Outside demo mode there is no rewrite and the demo route returns 404, so real API calls take no extra hop. A rewrite rather than a `src/proxy.ts`: Next buffers request bodies through a proxy (10 MB cap), which would truncate the real audio and image uploads.
- Tasks, calendar events and the notepad live in an in-memory store on `globalThis`, seeded from `libs/demo/seed.ts` with dates relative to server start; edits last until the server restarts. Calendar and task parsing, transcription and Language word and sentence lookups return canned results from the seed, and text-to-speech returns a short silent clip.
- The Tasks tab renders react-lib-tasks' `GoogleTasksComponent` against the demo `/api/tasks` instead of framing tasks-next. The Calendar tab always shows the agenda (the desktop Google Calendar embed needs a real account), using stand-in calendars from `DEMO_CALENDAR_SOURCES`, and Quick Links shows `DEMO_QUICK_LINKS`.
- Weather shows a notice instead of framing the live Weather app. Apps still lists the real app launchers, which open only when tapped.
- A new API route the demo should serve needs a `ROUTES` entry in `demo-api.ts`, or it returns 404 in the demo.
