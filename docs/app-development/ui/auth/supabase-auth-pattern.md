# Supabase Auth Pattern

Single shared Supabase project (`vb-supabase`, ref `jrdosjjgmsoodpjmjqxx`) provides Google-provider sign-in for all user-facing apps: `hearth`, `employee-handler-ui`, `small-business-next`, `local-manager-next`, `mobile-manager-next`, `balloono` (optional sign-in). All apps share one auth user pool — the same Google account is the same user everywhere.

Reference implementation: **local-manager-next** (the only app on the shared lib so far).

## Supabase config is Terraform-managed

[`infrastructure/terraform/supabase-auth.tf`](../../../../infrastructure/terraform/supabase-auth.tf) owns `site_url`, `uri_allow_list`, and the Google provider on the shared project. **Never edit these in the Supabase dashboard** — Terraform will revert them on the next apply, and the dashboard change is lost. Local Terraform env (including `SUPABASE_ACCESS_TOKEN` and `TF_VAR_supabase_google_client_secret`) is loaded from the Bitwarden `vb-vault-secrets` note by `infrastructure/terraform/scripts/load-vault-tf-env.sh`.

### The silent-fallback failure mode

A sign-in whose `redirectTo` is **not** matched by `uri_allow_list` does not error — Supabase silently redirects to `site_url` instead. The symptom is "I signed in and landed on the wrong app / a 404," not an auth error. So a missing or mistyped allow-list entry looks like a broken redirect, not a permissions problem. For the same reason, `site_url` must always point at a **real, deployed URL** (it is the fallback everyone hits when their entry is missing).

### Adding / changing redirect URLs

1. Get the app's real deployed domains from [`network-management.md`](../../../infrastructure/network-management.md) — the source of truth. **Provider projects follow the `staging-<name>` / `production-<name>` prefix pattern** (e.g. `staging-hearth.vercel.app`, `production-hearth.vercel.app`). Do **not** guess a bare `<name>.vercel.app` — that domain usually does not exist, so its sign-in silently falls through to `site_url`. This exact mistake was live for hearth and employee-handler-ui.
   Custom staging hosts for Hearth, Balloono and Manager have exact `/auth/callback` entries alongside their provider aliases; browser-origin callbacks work on either host.
2. Add one entry per app **per environment** to `uri_allow_list` in `supabase-auth.tf`: the local dev URL(s) plus each real staging and production URL. Prefer the exact `.../auth/callback` path form. The allow list is globbed with `/` as a separator, so `https://<domain>/*` matches only one path segment, not `/auth/callback`; an unmatched `redirectTo` falls back to the request's `Referer` (the app's root when it is allow-listed) before `site_url`. Apps whose `/*` entries still work sign in at that root, where supabase-js reads the session from the URL fragment and any callback-page logic never runs (`tasks-next`'s popup handoff depends on it). Keep entries grouped and commented by app, matching the existing style.
3. Only add apps that actually use Supabase sign-in (`signInWithOAuth` / `createSupabaseAuth`). Apps without Supabase auth (e.g. `findme`, `whiteboard`) do **not** belong here. Apps not yet deployed (not in `network-management.md`) get added when they ship.
4. `pnpm tf:plan` — confirm the **only** change is the `auth` attribute (the other blocks must show as unchanged; see the resource's own comment about why `api`/`database`/`network`/`storage` are pinned). Then `pnpm tf:apply`.
5. If a new local dev port is used, add both `http://localhost:<port>/*` and `http://127.0.0.1:<port>/*` — Supabase treats them as distinct origins and matches literally.

## Client side

- Instantiate `createSupabaseAuth` from `@vigilant-broccoli/react-lib-auth` (`libs/@vigilant-broccoli/react-lib-auth/src/lib/createSupabaseAuth.tsx`) once per app — see `apps/ui/local-manager-next/libs/auth.ts`. Config: Supabase env vars, optional extra Google scopes (e.g. Tasks/Calendar), and the app's home/login/callback routes.
- The factory returns `AuthProvider`, `useAuth`, `useAuthStatus` (`'loading' | 'authenticated' | 'unauthenticated'`), `signInWithGoogle`, `signOut`, `getSupabaseAccessToken`, `buildAuthHeaders`, `authFetch`, and `AuthCallbackPage`.
- Wrap the root layout in `AuthProvider`; for a Google-only login page, render `GoogleSignInPage` from `react-lib-auth` (`appName`, optional `tagline`, `onSignIn`) — it wraps `GoogleSigninButton` in the shared page layout, used by `local-manager-next`, `mobile-manager-next`, `hearth`, `employee-handler-ui`, and `small-business-next`. Apps with additional sign-in methods (e.g. hearth's email/password signup) compose `GoogleSigninButton` directly instead. The `/auth/callback` page renders `AuthCallbackPage`.
- The session lives in the Supabase JS client (localStorage), **not** an httpOnly cookie — the server never sees it implicitly. Every same-origin `/api/*` request must go through `authFetch`, which attaches `Authorization: Bearer <supabase access token>` and no Google token. A plain `fetch()` to `/api/*` gets a 401 from middleware.
- Google access is kept alive **server-side** from a stored Google refresh token, in both `local-manager-next` and `mobile-manager-next`. The Google `provider_token` itself expires after ~1 hour and Supabase never refreshes it, so apps must not call Google with it:
  1. Sign-in requests offline access (`access_type: 'offline'`, `prompt: 'consent'` in `signInWithOAuth` `queryParams`; `offlineAccess: true` in `createSupabaseAuth`), so the post-redirect session carries `provider_refresh_token`.
  2. `onAuthStateChange` POSTs `{ refreshToken }` with the Supabase bearer to the app's `/api/auth/google-token` (`onProviderRefreshToken` in `createSupabaseAuth`; `persistGoogleRefreshToken` in `mobile-manager-next`'s provider), which upserts it into the `google_oauth_tokens` table keyed by `user_email`.
  3. Google-backed routes read that row and call `resolveGoogleAccessToken` / `refreshGoogleAccessToken` from `@vigilant-broccoli/google-workspace`, caching the access token and its expiry in the same row (see [Server side](#server-side)).
- Neither `react-lib-auth` nor `mobile-manager-next`'s provider stores `provider_token` client-side; react-lib's `GoogleTasksAuthAdapter` needs only `authFetch`, `useAuthStatus` and `signInWithGoogle`.
- **Google reconnect must not end the Supabase session.** The two lifetimes are independent. A missing row or a refresh token Google revoked (`isRefreshTokenRevokedError`) makes Google-backed routes return 401; prompt re-consent via `signInWithGoogle` (see `GoogleReconnectView` in `GoogleTasks.tsx`, and `reconnectGoogle` in `mobile-manager-next`'s hand-rolled provider), which stores a fresh refresh token — never call `signOut`. Calling `signOut` here is what made sessions look ~1 hour long after the NextAuth migration.
- Only one Supabase client per browser context may own the stored session. Secondary clients (realtime, stateless server-side `getUser`) must be constructed with `persistSession: false`, `autoRefreshToken: false`, `detectSessionInUrl: false` — otherwise two auto-refresh tickers race on a rotating refresh token. See `apps/ui/local-manager-next/src/lib/supabase.ts`.

## Server side

- `src/proxy.ts` gates all `/api/*` routes by verifying the bearer token with `supabase.auth.getUser(token)` (`employee-handler-ui` adds an `ALLOWED_EMAILS` / `ALLOWED_EMAIL_DOMAINS` allowlist). `local-manager-next` has no proxy: it is localhost-only, so its routes authenticate only where they need the user's identity.
- Per-route helpers in `local-manager-next`:
  - `getUserEmail(req)` (`libs/server-auth.ts`) — re-verifies the bearer token and returns the email used as the per-user data key.
  - `getGoogleAccessTokenForRequest(req)` (`libs/google-token.ts`) — resolves the Google access token from the stored refresh token for Google API calls (Tasks, Calendar); a missing row or revoked refresh token throws a 401.
- `mobile-manager-next` (no `src/proxy.ts`; [demo mode](../../../../projects/nx-workspace/apps/mobile-manager-next/docs/features/demo.md) rewrites `/api/*` to its own handler) checks per route in `libs/api-auth.ts`: `requireAuth(req)` verifies the bearer and the `ALLOWED_EMAIL` check from `libs/auth-policy.ts`; `requireGoogleAuth(req)` adds the access token from `libs/google-token.ts` and returns 401 `{ error: 'google_token_expired' }` when Google must be reconnected.
- Both apps' `libs/google-token.ts` are thin wrappers over the server-only `@vigilant-broccoli/react-lib-auth/google-token-server` entry (`google-token-store.server.ts`, not exported from the lib's index so it stays out of client bundles). Its `storeGoogleRefreshToken` and `getStoredGoogleAccessToken` take the caller's Supabase admin client, the user email and (for resolving) the Google client ID and secret; the latter returns `null` when Google must be reconnected, and each app maps that to its own 401.
- The `google_oauth_tokens` table is created by `apps/ui/local-manager-next/supabase/migrations/20260722000000_create_google_oauth_tokens.sql` (RLS on, no policies: service-role only). Both apps share the Supabase project, so they read and overwrite the same row per email; whichever app signed in last owns the stored refresh token.
- `hearth` variant: per-route Supabase server client scoped to the caller's token plus Postgres RLS (`apps/hearth/libs/supabase-server.ts`) instead of email-keyed lookups.

## Env vars

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (client + token verification), `SUPABASE_SECRET_KEY` (admin client, server-only). Apps that refresh Google access server-side also need `GOOGLE_AUTH_PROVIDER_CLIENT_ID` and `GOOGLE_AUTH_PROVIDER_CLIENT_SECRET` (server-only; the same OAuth client as the Supabase Google provider).

## New app checklist

1. `libs/auth.ts` instantiating `createSupabaseAuth` with the app's routes/scopes.
2. `AuthProvider` in the root layout; login page; `auth/callback` page.
3. `src/proxy.ts` bearer-token guard on `/api/*`.
4. All same-origin `/api/*` calls via `authFetch`.
5. Callback URLs added to `uri_allow_list` in `supabase-auth.tf`, then `tf:apply` — follow [Adding / changing redirect URLs](#adding--changing-redirect-urls) exactly (real staging + production domains from `network-management.md`, not a guessed bare domain).

## Migration status

- `local-manager-next` — on the shared `react-lib-auth` module.
- `cloud-services-next`, `local-services-next`, `music-next` — use only `authFetch` from the shared module; they never sign in and read `local-manager-next`'s stored session.
- `hearth`, `employee-handler-ui`, `small-business-next`, `mobile-manager-next` — same pattern, but hand-rolled per-app copies predating the shared module; consolidation pending.
- `vb-express` (Fastify) — still on better-auth + API-key plugin; not part of this pattern yet.
