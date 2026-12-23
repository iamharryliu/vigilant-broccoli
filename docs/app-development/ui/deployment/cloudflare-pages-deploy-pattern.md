# Cloudflare Pages deploy pattern (static UI apps)

Static UIs in `apps/ui/*` and the Next.js static exports `apps/findme` and `apps/whiteboard` deploy to Cloudflare Pages via wrangler.

## Table of Contents

- [The wrangler target trio (per environment)](#the-wrangler-target-trio-per-environment)
- [Branch matching: every deploy passes `--branch` explicitly](#branch-matching-every-deploy-passes---branch-explicitly)
- [PR previews](#pr-previews)
- [Per-environment build config](#per-environment-build-config)
- [Next.js static exports](#nextjs-static-exports)
- [Sources outside the nx graph need their own trigger](#sources-outside-the-nx-graph-need-their-own-trigger)
- [Custom domains (Terraform)](#custom-domains-terraform)
- [New app checklist (Cloudflare-side)](#new-app-checklist-cloudflare-side)

Reference apps:

- `cloud-8-skate-react` — full staging + production + preview set, plus sitemap generation before deploy.
- `personal-website-react` — React variant with the same staging + production pair.
- `utilities-ui` — full staging + production + preview set, no per-environment build config.
- `context-md` — copy of `docs-md` over the agent-context snapshot.
- `calendars` — staging + production + preview set, with a live API base URL swapped per environment (`mode` alias in `vite.config.mts`).
- `docs-md` — full staging + production pair, no per-environment build config (`prune-deployments`'s `dependsOn` ordering is the reference for that part).
- `project-overview` — staging + production + preview set. Its `deploy` targets upload `dist/project-overview-cloudflare`, which `stage-cloudflare-pages` assembles from `dist/project-overview` plus freshly generated `public/repo-timeline.json` and `public/project-graph.json`: those come from non-cached targets and are gitignored, so a cache-hit `build` would otherwise ship stale copies. Its production hostnames still serve from GitHub Pages ([github-pages-deploy-pattern.md](./github-pages-deploy-pattern.md)) until they are attached to `production-project-overview`.

## The wrangler target trio (per environment)

- `ensure-cf-project` — `wrangler pages project list | grep -qw <project> || wrangler pages project create <project> --production-branch <branch>`. Auto-creation: the first deploy provisions the project, no console setup. `<branch>` is `main` for the staging project and `production` for the `:production` one — see the branch-matching rule below.
- `prune-deployments` — `scripts/prune-wrangler-deployments.ts <project> 10`: keeps the newest 10 deployments, deletes the rest (Pages accumulates one deployment per push otherwise). Give it its own `"dependsOn": ["ensure-cf-project"]` (`["ensure-cf-project:production"]` for the `:production` variant) rather than relying on `deploy`'s `dependsOn` list to order it — Nx doesn't serialize siblings listed there, so on a brand-new project `prune-deployments` can race ahead of `ensure-cf-project` and fail with "Project not found" the first time a project deploys. `docs-md` carries the correct form; copy it, not the `deploy` list's ordering.
- `deploy` — `wrangler pages deploy <dist dir> --project-name <project> --branch <branch>`, `dependsOn` the build and the two targets above.

Project names are environment-prefixed (`staging-docs-md`, `production-cloud-8-skate-react`); production mirrors the trio as `:production` target variants. Each app also carries a `manual-deploy` target (same command as `deploy`) — `manual-deploy-app.yml` dispatches whichever target name is chosen via `nx run-many -t $DEPLOY_TARGET`.

`bookmarks-react`, `utilities-ui` and `waiting-games` also publish a self-hostable image: `deploy` and `deploy:production` depend on `deploy-container`, which pushes `iamharryliu/<app>` (`latest` and `${COMMIT_SHA}`, amd64 + arm64) from the Vite dist folder onto `nginx-unprivileged` (port 8080). Only apps with no per-environment build config fit this, since the image carries whichever build ran. `manual-deploy` and `deploy:preview` do not push.

`office-presence-ui` is a demo-only site: one `demo-office-presence-ui` project (`--production-branch main`, `--branch main`), the trio plus `deploy:demo` (builds with `--configuration=production-env` to bake in the single demo API host) and `manual-deploy`, with no `:preview` trio because every build would call the one demo backend. `deploy-demo-apps` deploys it.

`photography-react` keeps its staging and production projects and adds a `demo-photography-react` project (`--production-branch main`, `--branch main`) through `ensure-cf-project:demo`, `prune-deployments:demo` and `deploy:demo`. `deploy:demo` builds with `--configuration=demo` (Vite `--mode demo`), so Vite loads the same `.env.demo` that `serve:demo` reads and the build never calls VB Express. `deploy-demo-apps` deploys it.

## Branch matching: every deploy passes `--branch` explicitly

Cloudflare files a deploy as a **Production** deployment only when its branch equals the project's `production_branch`; anything else becomes a **Preview**. Only Production deployments are served by the root `pages.dev` URL and by any attached custom domain. So the two settings must agree per environment, and they mirror the branches `deploy.yml` deploys from:

| Target | Project | `--production-branch` | `--branch` |
| --- | --- | --- | --- |
| `deploy` | `staging-*` | `main` | `main` |
| `deploy:production` | `production-*` | `production` | `production` |

Never leave `--branch` off and let wrangler infer it. It reads `GITHUB_REF_NAME`, which follows whichever trigger fired the run rather than the environment being deployed — `ci-rotate-secrets` calls `deploy.yml` with `environment: production` from a dispatch off `main`, and a `workflow_dispatch` with `environment: staging` can run from the `production` branch. Both mislabel the deploy and silently demote it to a Preview.

The failure is invisible: CI stays green, and the live URL keeps serving the last real Production deployment forever instead of the code that was just deployed — or shows "Nothing is here yet" if there has never been one. It went unnoticed until `cloud8skate.com` became the first custom domain on a `production-*` project; before that every domain pointed at a `staging-*` project, where the trigger branch and `production_branch` happened to agree.

**`ensure-cf-project` cannot repair an existing project.** It is a create-if-missing guard, so changing `--production-branch` in `project.json` only affects projects that don't exist yet. To change it on a live project, either delete the project and let the next deploy recreate it (which also drops any Terraform-managed `cloudflare_pages_domain` attachment — re-run `pnpm tf:apply` to restore it), or PATCH `production_branch` via the Cloudflare API.

## PR previews

`bookmarks-react`, `calendars`, `cloud-8-skate-react`, `component-library`, `context-md`, `docs-md`, `grind-75-react`, `personal-website-react`, `pomodoro-react`, `project-overview`, `tasks-next`, `utilities-ui` and `waiting-games` also carry a preview trio against a dedicated `preview-<site>` project, kept separate so the staging prune can't delete a PR's live preview:

- `ensure-cf-project:preview` — same auto-create as above.
- `deploy:preview` — `wrangler pages deploy <dist dir> --project-name preview-<site> --branch "$PREVIEW_BRANCH" --commit-hash "$PREVIEW_COMMIT"`. `PREVIEW_BRANCH` is `pr-<n>`, not a git branch, so Pages serves the PR at the alias `pr-<n>.preview-<site>.pages.dev`. It never equals the project's `production_branch`, which is what keeps every preview a Preview deployment per the rule above. `--commit-hash` is what ties a deployment back to a commit in the Cloudflare dashboard — the alias deliberately carries no commit, so that it stays stable as the PR is pushed to.
- `prune-deployments:preview` — `scripts/prune-wrangler-preview-deployments.ts preview-<site>`: keeps only the newest deployment of each **open** PR (`gh pr list --state open`, so it needs `GH_TOKEN`) and deletes the rest. It carries its own `dependsOn` for the same first-deploy race reason as the staging trio.

**The alias is keyed on the PR, not the branch, for two reasons.** Cloudflare sanitises a branch name into the alias host and truncates it to 28 characters, so `agent/task-implement-preview-branches-for-stateless-1790107341` collapsed to `agent-task-implement-preview` — two branches agreeing on the first 28 sanitised characters would silently share one alias. `pr-<n>` is short, unique, and readable. It also gives the prune a liveness signal that matches what a preview is for: a PR being closed, rather than a branch eventually being deleted.

`deploy-preview.yml` runs `deploy:preview` for the affected projects on every pull request (plus `project-overview`/`docs-md` when their out-of-workspace snapshot sources change), writes a table of the alias and per-deployment URLs to the job summary, then prunes. It is `pull_request`-triggered because a `push` event carries no PR number. `cron-cleanup-preview-deployments.yml` runs the prune for every project daily, collecting the previews of PRs that have since closed. Previews build with `--skip-nx-cache`: `VITE_BASE_PATH` isn't a build input, so a cached `/vigilant-broccoli/`-based Pages build could otherwise be served. Both workflows pass `--output-style=static`, since nx hides successful tasks' output and that output is the only record of the URLs deployed and the deployments deleted.

After the summary, `deploy-preview.yml` records each project that deployed as a GitHub Deployment with environment `pr-<n>/<app>` (`.github/scripts/record-preview-deployments.mjs`, sharing the `deploy.log` parsing in `preview-deployments.mjs`), whose `payload` carries the alias and immutable URLs. `local-manager-next` and `mobile-manager-next` read those records back for their Preview Deployments pages; the daily cleanup deletes closed PRs' deployments.

A new stateless site opts in by adding the trio — the workflows discover it via `nx show projects --withTarget=deploy:preview`. Previews deploy static frontend bundles; they do not provision isolated backends. `calendars` reads the staging VB Express public event-calendar endpoint, whose read-only, credential-free CORS policy accepts the stable and immutable `preview-calendars` subdomains. `cloud-8-skate-react` also uses its staging API configuration and generates its sitemap before deployment. Its contact form retains the existing API CORS and reCAPTCHA restrictions; preview origins do not gain write access to the API. PR-scoped URLs are published in the workflow summary and removed when the PR closes; they are not permanent application URLs for monitoring or the application directory.

`tasks-next` is a Vercel server app with no Pages staging or production, so its trio is preview-only and its `deploy:preview` depends on `build:preview`, a static browser-storage-only export described in its [PR preview](../../../../projects/nx-workspace/apps/ui/tasks-next/docs/features/preview.md) note.

## Per-environment build config

`deploy:production` builds with `--configuration=production-env`, baking per-env fly URLs into the bundle at build time (static sites cannot read env vars at runtime). `environment.ts` → `environment.production.ts` cannot be a `fileReplacements` swap because the inferred Vite build ignores `fileReplacements` (see the [nx-workspace nuance](../../../../projects/nx-workspace/CONTEXT.md#filereplacements-in-a-vite-apps-projectjson-is-ignored)); `calendars`, `cloud-8-skate-react` and `personal-website-react` set the `production-env` configuration's `mode` to `production-env` and alias the environment module in `vite.config.mts` instead.

## Next.js static exports

`findme` and `whiteboard` use `output: 'export'` and export to `dist/apps/<app>`. Their build targets cache that complete directory; Wrangler uploads it using the same staging/production trio as `docs-md`.

Each app's `next.config.js` sets `env` from the `infrastructure` lib's `supabase-next-env.js`, which reads the public Supabase URL and publishable key from `supabase-public.json`, the single committed copy of both. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` environment variables override those defaults at build time. Nx infers the `infrastructure` dependency from that `require`, and both variables are build inputs, so changes invalidate cached bundles. No Pages runtime variables or Supabase service-role keys are needed.

For the hosting cutover, apply the staging Access additions in `cloudflare-staging-ui.tf` before publishing staging. Deploy the production Pages projects before applying the domain attachments and DNS updates in `cloudflare-collaboration-apps.tf`. Its `moved` blocks retain the existing DNS records. Keep the old Vercel projects until the custom domains serve the Pages builds and collaboration has been checked in two browsers; remove the old projects afterward. Terraform applies stay local.

## Sources outside the nx graph need their own trigger

`deploy.yml` picks what to deploy with `nx show projects --affected`, so an app whose content comes from outside the nx graph is invisible to it. `docs-md`, `grind-75-react` and `context-md` are such apps: their `build-snapshot` targets read `snapshot.config.json`, rooted at the repo's `notes/` tree (`docs-md`), at `projects/grind-75/` plus the `rootNotes` markdown files in its config (`grind-75-react`, served at `grind-75.vigilant-broccoli.app` from `production-grind-75-react`), or at `CONTEXT.md`, `TODO.md`, `docs/**`, `setup/dotfiles/agent-skills/**` and every `CONTEXT.md` (`context-md`). `personal-website-react` is another: its `pre-build` renders the resume PDF from `notes/personal/career/resume.json`, so only that file maps to it (a change under the rest of `notes/` deploys `docs-md` alone). `deploy.yml` covers the gap itself: its `push.paths` list those sources, and its "Check if deployment needed" step adds each app to the affected list when a changed file matches its sources, the same mapping `deploy-preview.yml` uses for previews. A content change therefore deploys staging, passes `deploy-release`'s gate and reaches production like any app change: the production run applies the same mapping to the diff since the `production-deployed` tag. If another app grows an out-of-graph content source, add its paths to `deploy.yml`'s `push.paths`, its pattern to that step and to `deploy-preview.yml`, and its sources to its `snapshot.config.json`.

## Custom domains (Terraform)

Terraform owns the `cloudflare_pages_domain` attachment and its DNS record — one `cloudflare-<site>.tf` per site in `infrastructure/terraform/`. `cloudflare-cloud8skate.tf` is the plain pattern. Private content is deliberately not served from Pages at all — it stays on the self-hosted Gitea VM behind Access, since a Pages deploy would copy it onto a CI runner and Cloudflare storage. Production custom domains are attached to the production project — `harryliu.dev` points at `production-harryliu-dev-react`, `cloud8skate.com` is attached to `production-cloud-8-skate-react` (the first domain on a `production-*` project, which is what surfaced the branch-matching rule above), and `docs.harryliu.dev` now points at `production-docs-md`, `context.vigilant-broccoli.app` at `production-context-md`, `bookmarks.vigilant-broccoli.app` (its own zone, looked up by name) at `production-bookmarks-react`, `utilities.vigilant-broccoli.app` at `production-utilities-ui`, and `components.vigilant-broccoli.app` at `production-component-library`, `calendar.harryliu.dev` at `production-calendars`, and `waiting.vigilant-broccoli.app` at `production-waiting-games`. Public URLs per domain: [network-management.md](../../../infrastructure/network-management.md).

Staging Pages projects are gated by `cloudflare-staging-ui.tf` on `<project>.pages.dev`, `*.<project>.pages.dev` and the mapped staging custom hostname, protecting branch and immutable deployment URLs as well as the root. Add every new staging project to `staging_pages_projects` and apply Terraform before publishing it. Production and dedicated `preview-*` projects keep their existing access settings. [Cloudflare's Pages Access guidance](https://developers.cloudflare.com/pages/platform/known-issues/#enable-access-on-your-pagesdev-domain) explains why both hosts need protection. Upptime checks the anonymous Access login redirect without credentials ([monitoring](../../../infrastructure/upptime.md#staging-ui-access)).

Staging counterparts of existing `harryliu.dev` UI domains use `staging-<production-label>.harryliu.dev`, with `staging.harryliu.dev` for the personal apex. `staging_pages_domains` in `cloudflare-staging-ui.tf` owns the Pages attachments and proxied CNAMEs, both dependent on the existing owner Access applications. Provider project identities and alias protection remain intact. Public hostname destinations use the provider's [supported `destinations` schema](https://registry.terraform.io/providers/cloudflare/cloudflare/5.23.0/docs/resources/zero_trust_access_application); Cloudflare documents [multiple application domains](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/). The Cloud 8 Skate staging project retains only its existing Pages aliases. Follow [activation and verification](../../../infrastructure/network-management.md#staging-ui-custom-domains) after merging; do not assume configured domains are live.

## New app checklist (Cloudflare-side)

1. Wrangler target trio (staging, and `:production` variants unless deliberately single-env) + `manual-deploy` in `project.json` — copy `docs-md`, which has `prune-deployments`'s `dependsOn` ordering right (`personal-website-react` and `cloud-8-skate-react` were both missing it until it caused a first-deploy CI failure).
2. Matching `--production-branch`/`--branch` pair per environment (`main` for staging, `production` for `:production`) on every wrangler command.
3. `cloudflare-<site>.tf` if the site gets a custom domain.
4. The `:preview` trio if the site is stateless and should get PR previews.
