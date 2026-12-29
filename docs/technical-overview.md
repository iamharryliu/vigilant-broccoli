# Technical Overview

## Table of Contents

- [Agentic](#agentic)
- [Architecture](#architecture)
- [CI/CD](#cicd)
- [Communication](#communication)
- [Data](#data)
- [Delivery and Infrastructure](#delivery-and-infrastructure)
- [Frontend](#frontend)
- [Performance](#performance)
- [Platform](#platform)
- [Reliability](#reliability)
- [Security](#security)
- [Storage](#storage)

## Agentic

| Technique | Used in | Doc |
| --- | --- | --- |
| Agentic PR automation | `agentic-pr-create` and `agentic-pr-update` through Actions, Docker/VM sandbox and local CLI; scheduled `cron-agentic-pr-create-*` audits; local-manager-next's owner-started Tickets "Solve with agent" ([feedback-tickets.md](../projects/nx-workspace/apps/ui/local-manager-next/docs/features/feedback-tickets.md#solve-with-agent)) | [agent-support.md](./agent-support.md) |
| Agentic sandboxing | Docker/VM sandbox runners with isolated checkouts, tokens and egress; `test-smoke-agent-sandbox-image` builds the image; `local-docker-create-pr-*` skills | [agent-support.md](./agent-support.md) |

## Architecture

| Technique | Used in | Doc |
| --- | --- | --- |
| BaaS (Backend as a Service), shared | One Supabase project for auth across `hearth`, `employee-handler-ui`, `local-manager-next` and others | [supabase-auth-pattern.md](./app-development/ui/auth/supabase-auth-pattern.md) |
| BFF (Backend for Frontend) / gateway | `local-manager-next` rewrites path prefixes to `cloud-services-next` and other Next.js apps |  |
| Distributed system | Independently deployed services across Fly, Cloudflare Workers and Pages, an OCI VM and a LAN Pi, talking over HTTP, SSE and Socket.IO, with state split across Supabase Postgres, MongoDB, R2 and SQLite volumes | [repo-operations.md](./repo-operations.md) |
| Edge proxy | `status-proxy` Cloudflare Worker fronting the project-overview build; Nx remote cache Worker |  |
| Microservices | Fastify services on Fly: `bucket-service`, `email-service`, `email-subscription-service`, `feedback-service`, `llm-service`, `media-service`, `office-presence-service`, `vb-express` | [fly-service-pattern.md](./app-development/api/deployment/fly-service-pattern.md) |
| Modular boundaries | Nx `@nx/enforce-module-boundaries` with `visibility:public` and `visibility:private` tags across apps and libs | [app-development.md](./app-development/app-development.md) |
| Monorepo | Nx workspace under `projects/nx-workspace` holding every app and lib | [app-development.md](./app-development/app-development.md) |

## CI/CD

| Technique | Used in | Doc |
| --- | --- | --- |
| Deploy fan-out | `deploy.yml` fans staging deploys out per app; `manual-deploy-app` deploys one app to a chosen environment; `deploy-demo-apps` runs after each successful staging fan-out | [workflow-conventions.md](./ci/workflow-conventions.md) |
| Keyless cloud auth | GCP Workload Identity Federation as the only required repo secrets; every other credential read from GCP Secret Manager or Vault | [workflow-conventions.md](./ci/workflow-conventions.md) |
| npm package publishing | Published React libs released through `nx-release-publish` | [app-development.md](./app-development/app-development.md) |
| PR checks | `ci-pr-check` and commitlint on PR titles | [workflow-conventions.md](./ci/workflow-conventions.md) |
| PR preview deploys | `deploy-preview` deploys each affected project with a `deploy:preview` target to a `preview-<site>` Cloudflare Pages project | [workflow-conventions.md](./ci/workflow-conventions.md) |
| Pull-based deploys | Watchtower polls Docker Hub every 5 minutes, so a new `socket-server-socketio` image goes live after the fan-out | [self-hosting.md](../projects/nx-workspace/apps/socket-server-socketio/docs/features/self-hosting.md) |
| Workflow prefix routing | Filename prefixes (`ci-`, `cron-`, `deploy-`, `manual-`, `test-`) decide a workflow's trigger, permissions and concurrency rules | [workflow-conventions.md](./ci/workflow-conventions.md) |

## Communication

| Technique | Used in | Doc |
| --- | --- | --- |
| Event-driven (publish/subscribe) | `socket-server-socketio` rooms fed by one fan-out from Socket.IO and `POST /publish`; Supabase Realtime in the `realtime` lib | [sse-transport.md](../projects/nx-workspace/apps/socket-server-socketio/docs/features/sse-transport.md) |
| SSE (Server-Sent Events), one-way push | `socket-server-socketio` `GET /events`; `useEventStream` (`EventSource`) behind the deploy toasts in `local-manager-next`; publishers use `POST /publish` (`deploy-notify` script, `/api/chat/publish`, `/api/notifications/test`) | [sse-transport.md](../projects/nx-workspace/apps/socket-server-socketio/docs/features/sse-transport.md) |
| WebSockets (Socket.IO), two-way | `socket-server-socketio` chat rooms through `useChatRoom` in `react-lib-higher-level`; the `chat` app and the Chat Demo variants in `local-manager-next` | [chat-demo.md](../projects/nx-workspace/apps/ui/local-manager-next/docs/features/chat-demo.md) |

## Data

| Technique | Used in | Doc |
| --- | --- | --- |
| Multi-tenancy (shared project, per-user isolation) | One Supabase project and auth user pool shared by every app, with row level security on per-user tables such as `app_tasks` in `tasks-next`; socket rooms namespaced as `app:receiverId` | [supabase-auth-pattern.md](./app-development/ui/auth/supabase-auth-pattern.md) |
| Polyglot persistence | Supabase Postgres for `hearth` and `vb-express` (Better Auth in its own `vb_express_auth` schema), MongoDB for `local-manager-next`, SQLite on the Mac host and on a Fly volume for `office-presence-service` | [repo-operations.md](./repo-operations.md) |
| Schema migrations | `scripts/migrate.ts` applies each app's `supabase/migrations` folder and tracks files in `schema_migrations`; `deploy.yml` runs it before any app deploys | [database-migrations.md](./ci/database-migrations.md) |

## Delivery and Infrastructure

| Technique | Used in | Doc |
| --- | --- | --- |
| Containerization | Self-hostable Docker images such as `job-hunt-next` and `employee-handler-ui`; Fly services ship as images | [fly-service-pattern.md](./app-development/api/deployment/fly-service-pattern.md) |
| IaC (Infrastructure as Code) | Terraform under `infrastructure/terraform` | [terraform.md](./ci/terraform.md) |
| Scheduled jobs and workflow automation | `cron-*` and `manual-*` GitHub Actions workflows | [workflow-conventions.md](./ci/workflow-conventions.md) |
| Static site hosting | `project-overview` on GitHub Pages and Cloudflare Pages; static `apps/ui/*` apps, `findme` and `whiteboard` on Cloudflare Pages | [cloudflare-pages-deploy-pattern.md](./app-development/ui/deployment/cloudflare-pages-deploy-pattern.md) |

## Frontend

| Technique | Used in | Doc |
| --- | --- | --- |
| MFE (Micro-Frontends), runtime composition | `local-manager-next` embeds `job-hunt-next`, music and quick links through iframes (`/embed`) |  |
| Optimistic updates with rollback | `react-lib-checklist` consumers: `hearth`, `job-hunt-next`, `react-lib-tasks` | [checklist-completion.md](../projects/nx-workspace/libs/@vigilant-broccoli/react-lib-checklist/docs/features/checklist-completion.md#consumer-contract) |

## Performance

| Technique | Used in | Doc |
| --- | --- | --- |
| Affected-only builds | The `nx-affected` job in `ci-pr-check` lints, tests and builds only affected projects; deploy targets come from `nx show projects --affected` | [workflow-conventions.md](./ci/workflow-conventions.md) |
| Build-time data generation | `project-overview` runs `generate-repo-timeline`, `generate-project-graph` and `generate-openapi` before serving or building, so pages load static JSON | [repo-timeline.md](../projects/nx-workspace/apps/ui/project-overview/docs/features/repo-timeline.md) |
| Fast bundlers | esbuild (`@nx/esbuild`) for Fastify services such as `vb-express`; Vite for static React UIs such as `project-overview` |  |
| Lazy loading on scroll | `IntersectionObserver` in `FileExplorer` (`file-explorer`) and `GoogleTasks` (`react-lib-tasks`) |  |
| Remote computation cache | Nx self-hosted remote cache at `nx-cache.vigilant-broccoli.app`, read by `ci-pr-check` with a read token | [secret-management.md](./infrastructure/secret-management.md#nx-cache) |

## Platform

| Technique | Used in | Doc |
| --- | --- | --- |
| Automated dependency updates | Dependabot for root npm and GitHub Actions; `cron-dependency-update-minor` for nx-workspace minor and patch updates; Renovate grouping and major-version approval | [code-quality-tools.md](./code-quality-tools.md) |
| Commit contract and pre-commit hooks | `pre-commit` running commitlint (`<type>(<scope>): <Capitalized subject>.`), lint-staged, Prettier, Black and file hygiene hooks locally and in `ci-pr-check` | [code-quality-tools.md](./code-quality-tools.md) |
| Generated repo stats | `repo-stats` pre-commit hook keeps the app, service, image and package counts in the README current | [code-quality-tools.md](./code-quality-tools.md) |
| Root scripts and cheatsheets | Root `package.json` scripts documented in `docs/cheatsheet.md` and browsed through `scripts/node/cheatsheet.mjs`; shell aliases under `setup/dotfiles` | [cheatsheet.md](./cheatsheet.md) |
| Static analysis and secret scanning | ESLint (including `import/no-cycle` and `require-dark-variant`), CodeQL, Gitleaks and the deploy security gate | [code-quality-tools.md](./code-quality-tools.md) |
| Testing | Vitest for Nx projects, Playwright end-to-end tests for `component-library` and `local-manager-next`, `unittest` for LeetCode | [code-quality-tools.md](./code-quality-tools.md) |
| Toolchain pinning | `mise.toml` for tool versions and `.nvmrc` for Node |  |

## Reliability

| Technique | Used in | Doc |
| --- | --- | --- |
| Backups and restore testing | Nightly `cron-backup.yml` with one job per store (repo zip, Gitea repos, mongodump, pg_dump); `test-smoke-backup-restore` | [repo-operations.md](./repo-operations.md) |
| Drift detection | `cron-terraform-drift` for infrastructure and `cron-dependency-pin-drift` for workspace dependency pins | [terraform.md](./ci/terraform.md) |
| End-to-end and security testing | `test-e2e-*` and `test-security-*` workflows against deployed services | [workflow-conventions.md](./ci/workflow-conventions.md) |
| Health checks and smoke tests | `ci-health-check` and the `test-smoke-*` workflows; `/health` on `socket-server-socketio` | [workflow-conventions.md](./ci/workflow-conventions.md) |
| Quota monitoring | `cron-check-<vendor>-quota` workflows such as `cron-check-elevenlabs-quota` | [free-tier-infrastructure.md](./infrastructure/free-tier-infrastructure.md) |
| Rate limiting | `createRateLimitPlugin` in the `fastify` lib, used by `vb-express`; publish rate limit in `socket-server-socketio` |  |
| Uptime monitoring | Upptime in its own repository, with an entry per public URL | [upptime.md](./infrastructure/upptime.md) |

## Security

| Technique | Used in | Doc |
| --- | --- | --- |
| Secret management | GCP Secret Manager and Vault instead of GitHub Actions repo secrets | [secret-management.md](./infrastructure/secret-management.md) |
| User management (authentication and API keys) | Supabase Google sign-in shared by `hearth`, `employee-handler-ui`, `small-business-next`, `local-manager-next`, `mobile-manager-next` and `balloono`; better-auth, API keys (`api-keys` routes) and room tokens in `vb-express` and `socket-server-socketio` | [supabase-auth-pattern.md](./app-development/ui/auth/supabase-auth-pattern.md) |

## Storage

| Technique | Used in | Doc |
| --- | --- | --- |
| Expiring cache storage | R2 bucket `nx-cache` behind the `nx-cache.vigilant-broccoli.app` Worker, with a 7-day lifecycle for build cache | [repo-operations.md](./repo-operations.md) |
| Object storage proxy | `bucket-service` over AWS S3 and Cloudflare R2 through the `storage` lib; `vb-express` reaches it through its storage client |  |
| Private buckets as code | Terraform-defined private R2 buckets such as `home-docs` and `where-is` for `hearth` | [repo-operations.md](./repo-operations.md) |
| Self-hosted storage | Gitea on OCI for the journal and strandbaden repos, Seafile, and the Jellyfin media drive on the Pi | [jellyfin-pi.md](./infrastructure/jellyfin-pi.md) |
