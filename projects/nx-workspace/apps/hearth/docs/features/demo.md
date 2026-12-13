# Demo Mode

`pnpm serve:demo hearth` runs Hearth on bundled sample data with no Supabase, Vault, VB Express or media service. It loads `.env.demo`, which sets `NEXT_PUBLIC_HEARTH_DEMO=true`.

`nx run hearth:deploy:demo` publishes the same build to the `demo-hearth` Vercel project (`demo-hearth.vercel.app`) through `deploy-vercel.ts`, which pushes `.env.demo` as the only environment and reads nothing from Vault. The `deploy-demo-apps` workflow runs it when Hearth is affected after a staging deploy, and `manual-deploy-app` with environment `demo` runs it by hand. The project is public (no Vercel Authentication), so the demo's open-read caveats below apply to anyone on the internet.

- `IS_DEMO` (`libs/demo/demo-mode.ts`) is read as a literal so Next inlines it into the server and browser bundles.
- `libs/supabase.ts` and `libs/supabase-server.ts` return an in-memory stand-in (`libs/demo/fake-supabase.ts`) instead of a Supabase client, so routes and pages run unchanged. It implements only the PostgREST calls Hearth makes (`select`/`insert`/`update`/`upsert`/`delete`, `eq`/`neq`/`is`/`in`/`gt`/`gte`/`lt`/`lte`/`contains`/`match`, `order`/`limit`/`range`, `single`/`maybeSingle`, and the nested selects listed in `EMBEDS`); `rpc` always fails and Realtime channels are no-ops.
- Auth is a fixed signed-in user (Jordan, owner of "Maple House"). Routes that call `auth.getUser()` accept only the demo bearer token, but list routes never check it and there is no per-row access control, so every record is readable by any caller.
- Seed rows are in `libs/demo/seed.ts`, dated relative to server start. The server store lives on `globalThis` and resets on restart; the browser copy only serves `homes` and `home_members` and is read-only.
- `src/proxy.ts` answers 403 for routes that need Claude, R2 or the media service (uploads, analyze, chat, tag generation, the whiteboard assistant). Invites, sign-up, Google sign-in and RPC-backed actions (receipts, joining by link) are unavailable.
- A table with no seed rows reads as empty; Receipts, Price Tracker, Docs and Whiteboard are empty in the demo.
- Adding a table the demo should show means seeding it in `libs/demo/seed.ts`, and a new nested select means an `EMBEDS` entry in `fake-supabase.ts`.
