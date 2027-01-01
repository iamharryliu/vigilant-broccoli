# Vercel deploy pattern (Next.js apps)

Deploys for `hearth`, `weather-next`, `balloono`, `gravity-guy`, `mobile-manager-next`, `chat`. `employee-handler-ui` has no staging or production Vercel project (its `deploy` and `deploy:production` still push the Docker image) — it deploys to Vercel only through its `deploy:demo` target (project `demo-employee-handler-ui`), run by the `deploy-demo-apps` workflow on each successful staging `deploy-fanout` or by hand via `manual-deploy-app` with environment `demo`. `hearth` also has a public `deploy:demo` target (`demo-hearth`) serving bundled in-memory sample data from its `.env.demo`, with no Vault secrets. `job-hunt-next` also has a public `deploy:demo` target (`demo-job-hunt-next`), serving bundled fictional data with `NEXT_PUBLIC_JOB_HUNT_DEMO=true`; its other deploy targets still publish the self-hostable Docker image. Everything runs through `scripts/deploy-vercel.ts`.

## Table of Contents

- [Targets](#targets)
- [What the script does](#what-the-script-does)
- [The build runs on the runner, not on Vercel](#the-build-runs-on-the-runner-not-on-vercel)
- [Domains are explicit records, not derived from the project name](#domains-are-explicit-records-not-derived-from-the-project-name)
- [Staging Access](#staging-access)
- [Gotchas](#gotchas)
- [New app checklist (Vercel-side)](#new-app-checklist-vercel-side)

## Targets

Each app defines a `deploy` (staging) / `deploy:production` pair that sets `VERCEL_PROJECT_ID=<env>-<app>` and `VERCEL_ORG_ID`, then runs `NODE_EXTRA_CA_CERTS=./scripts/vault-ca.crt node --import tsx scripts/deploy-vercel.ts <app> <env>` (copy `hearth`'s targets). A demo-only app instead defines a single `deploy:demo` target with `VERCEL_PROJECT_ID=demo-<app>` and `<env>` = `demo` (see `employee-handler-ui`); `deploy.yml` does not run it, so a workflow on `deploy-fanout` has to.

`VERCEL_PROJECT_ID` must be the project **name** (`staging-hearth`), never a `prj_` ID — `ensureProjectExists` creates the project by that name on first deploy, so a new (or renamed) app needs no manual console setup. Each repo environment is its own Vercel project. Repository-only renames can retain existing provider names: `mobile-manager-next` explicitly deploys to `staging-vb-manager-next-mobile` / `production-vb-manager-next-mobile`. Its Terraform DNS map key remains `vb-manager-next-mobile` so domain attachment still targets the existing production project; hosting summaries map the new Nx identity to the same legacy provider name.

## What the script does

1. Looks the app up in its `projectConfigs` map — **a new app must be added there** (`hardcodedSecrets`, optional `envExamplePath` and `secretAliases`, `settings`).
2. Syncs env vars via `vercel env add --force` (overwrite in place): `hardcodedSecrets` (the Supabase public pair for all apps; `hearth` also derives `VB_EXPRESS_URL` / `EMAIL_SERVICE_URL` from the environment so each env talks only to same-env fly siblings) plus the remaining keys of the app's `.env*.example` pulled from Vault. An optional `secretAliases` map (target env name → Vault key) reads another Vault key for a target: `hearth` (not demo), `mobile-manager-next` and `chat` push their scoped `VB_EXPRESS_API_KEY_<APP>` as `VB_EXPRESS_API_KEY`, so app code keeps one name. An alias missing or empty in Vault fails the deploy naming the alias (never falling back to the target's own value, which would ship the admin `VB_EXPRESS_API_KEY`); run the rotate-secrets workflow or add the alias to Vault `kv/data/secrets`. Vars always go into the Vercel `production` environment — the staging/production split lives in the project name, not Vercel's env tiers.
3. Ensures + patches project settings on every deploy: `framework: nextjs`, `rootDirectory: projects/nx-workspace`, `buildCommand: nx build <app>` (plus `--skip-nx-cache` for standalone-output apps), `installCommand: pnpm install --frozen-lockfile`, `outputDirectory: dist/.../.next`.
4. Runs `npx vercel build --prod --cwd <repo root> --output <out>` to build and package on the runner, then `npx vercel deploy --prebuilt --prod --cwd <out cwd>` to upload it.

`VERCEL_TOKEN` comes from the environment or is fetched from Vault.

## The build runs on the runner, not on Vercel

The Hobby plan builds **one deployment at a time**, so letting Vercel build every Next.js app serialised them into ~20 min of each full deploy — the single largest cost in `deploy.yml`. Building locally and uploading the result sidesteps that cap, because a `--prebuilt` deployment has nothing left to build.

Five constraints shape the wiring. Each one fails in a way that points nowhere near its cause:

- **The whole `.vercel` directory must be cleared before each build — this is the one that fails silently.** `vercel build` takes its settings from an existing `.vercel/project.json` in preference to `VERCEL_PROJECT_ID`, so a link left behind by the previous app makes it build **that app's project** instead. The upload still goes to the correct project, so every app ends up publishing the first app's code under its own name, with a green deploy and no error anywhere. Clearing only `.vercel/output` is not enough; the link and the pulled env file have to go too.
- **An app using Next's `output: 'standalone'` cannot be built from the Nx cache.** Standalone writes the server into `.next/standalone` as a tree of symlinks into the pnpm store; Nx caches it, but the restored tree is not packageable — `vercel build` finds no server entrypoint, fabricates `<repoRoot>/apps/<app>/noop.js` and dies with `Cannot find module 'next/dist/compiled/next-server/server.runtime.prod.js'` resolving from it. Only a real build works, so `STANDALONE_OUTPUT_PROJECTS` in the script adds `--skip-nx-cache` for those. Verified both ways: a full cache hit fails for `employee-handler-ui` (Job Hunt also uses standalone output) and succeeds for `findme`, so the other apps keep the cache and the ~1 min per app it saves. The same symptom also appears if the `buildCommand` is replaced with a no-op or the app is pre-built by an nx `dependsOn: ["build"]` — `vercel build` has to run the build itself either way.
- **Build-time env must be passed in the process environment.** `vercel build` does not fetch env from the API (that path is only reachable via `--id`); it loads `<cwd>/<rootDirectory>/.vercel/.env.<target>.local`. But `vercel pull` writes that file to `<cwd>/.vercel/` instead, so with a `rootDirectory` set it never loads — and the CLI only debug-logs the miss. Any app constructing a Supabase client at module scope then fails with `supabaseUrl is required`. The script passes `allSecrets` directly instead, which also keeps concurrent deploys off a shared file.
- **The upload must also run from the repo root.** A per-app cwd looks tempting for isolation, but the serverless functions reference their dependencies by repo-relative path (`projects/nx-workspace/node_modules/...`) and the upload resolves those against its cwd, so anywhere else it fails with `Please ensure project dependencies have been installed`. `--output` is therefore passed explicitly: `vercel build` defaults to `<cwd>/<rootDirectory>/.vercel/output` while the upload reads `<cwd>/.vercel/output`, and left alone the two never meet.
- **The build and its upload run together under one lock, one app at a time.** Because both must run from the repo root, every app shares a single `.vercel` directory, and `VERCEL_DIR` is a hardcoded constant in the CLI so there is nothing to redirect. Concurrently the last `vercel build` pull wins and apps read each other's project settings — which is how four apps ended up running `nx build whiteboard` and Nx aborted with `Recursive task invocation detected`. The lock spans the pair, not just the build, since the shared output directory is what the upload reads. Combined with clearing `.vercel` at the top of each turn, that also means a build which fails late cannot leave one app's output for the next app to upload. Note a local concurrency test proves little here: the window is timing-dependent and passes on fast disks.

## Domains are explicit records, not derived from the project name

Renaming a project does **not** move its `<name>.vercel.app` domain, and `vercel deploy` never adds or removes domains — it only points the project's existing domains at the new deployment. Attach/detach via the API (`POST`/`DELETE /v9/projects/{idOrName}/domains`, `VERCEL_TOKEN` from Vault). When renaming a deployed instance, add the new `<name>.vercel.app` domain and remove the old one explicitly.

A custom `harryliu.dev` subdomain for one of these apps is attached automatically: declare it in `infrastructure/terraform/cloudflare-vercel-apps.tf`'s `vercel_app_subdomains` map (which also creates the Cloudflare CNAME), and `pnpm tf:apply`'s `post-apply.sh` step reads that map back via `terraform output -json vercel_app_subdomains` and calls `scripts/vercel-domains.ts add production-<key> <domain>` for each entry. It also reads `staging_vercel_app_subdomains` and attaches each domain to `staging-<key>` after enforcing Vercel Authentication for all deployments. No dashboard attachment is needed. The target projects (`production-<key>` and `staging-<key>`) must already exist (`ensureProjectExists` above creates it on first deploy).

Staging domains use `staging-<production-label>.harryliu.dev`; the derived staging map adds DNS without changing production resource addresses or legacy Manager project keys. Follow [activation and verification](../../../infrastructure/network-management.md#staging-ui-custom-domains). Hearth staging builds retain the staging VB Express backend.

## Staging Access

`deploy-vercel.ts` enables [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication) with `ssoProtection.deploymentType: "all"` on every staging project before it deploys, and fails the deploy if the API call fails. `all` is required: staging projects deploy with `--prod`, and the default scope only covers previews. It covers the project's alias, immutable deployment URLs and every path, including API routes and assets, so no application code is involved. Only members of the Vercel team (the owner) can sign in. Production and demo projects stay public unless their `projectConfigs` entry sets `privateApp`, which gates every environment the same way (`mobile-manager-next` and `chat`, including their custom domains).

Anonymous requests receive HTTP 302 to `vercel.com/sso-api`. Upptime and the health checks expect that 302 with redirects disabled ([monitoring](../../../infrastructure/upptime.md#staging-ui-access)), so they need no bypass token. Do not add a protection-bypass secret for monitoring.

Existing projects pick the protection up on their next staging deploy.

## Gotchas

- Apps with Supabase sign-in need their real deployed domains in `uri_allow_list` — follow [supabase-auth-pattern.md](../auth/supabase-auth-pattern.md); a missing entry silently redirects to `site_url`.
- `vercel deploy` must keep `--archive=tgz`: per-file uploads across all apps exhaust the free plan's 5000 uploads/24h and fail with `Too many requests - try again in 24 hours (more than 5000, code: "api-upload-free")`. The limit resets after 24 hours, so re-runs fail until then.
- Vercel CLI v69+ refuses `vercel env rm --yes` when it detects an agent, so a remove-then-add sync fails with `A variable with the name ... already exists`. Overwrite with `env add --environment <env> --force` and remove with `--confirm-name <key>`, never `--yes`.
- A deploy killed while it holds the build lock leaves `projects/nx-workspace/dist/.vercel-deploy-lock` behind, and every later deploy waits silently for 20 minutes after syncing secrets, then fails with `Timed out waiting for the build lock`. If no other `deploy-vercel.ts` process is running, `rmdir` the lock and rerun.

## New app checklist (Vercel-side)

1. `deploy` / `deploy:production` target pair in `project.json`.
2. Entry in `projectConfigs` in `scripts/deploy-vercel.ts`. Set `envExamplePath` only when the app's example file lists keys to pull from Vault ([why](../../../infrastructure/secret-management.md#local-config-files)).
