# Agent Context

Shared repository guidance. Edit `CONTEXT.md`; `AGENTS.md` is a relative symlink to it.

## Table of Contents

- [Doc Map](#doc-map)
- [Dev Tooling](#dev-tooling)
  - [Root Scripts Conventions](#root-scripts-conventions)
  - [Toolchain](#toolchain)
- [CI](#ci)
- [App Development](#app-development)
  - [UI](#ui)
  - [API](#api)
  - [Documentation](#documentation)
- [Git](#git)
- [Responses](#responses)
- [Coding Conventions](#coding-conventions)

## Doc Map

Read the relevant document before working on its subject. Before editing a directory, read every `CONTEXT.md` along its path, including applicable `## Nuances` entries, and follow any `## Agent Context` upkeep instructions in its `README.md`.

| Doc | When to read / upkeep |
| --- | --- |
| [agent-support.md](./docs/agent-support.md) | Agentic operations, skills, adapters, entry-point parity, and where a new rule or instruction belongs. |
| [agentic-pr-maintenance.md](./docs/ci/agentic-pr-maintenance.md) | Scheduled conflict resolution and CI fixes on open PRs, triaged fixes for failing workflows on `main`, CodeQL alert fixes with recommended dismissals, and exact pins for global package installs: selection, dedupe and attempt caps. |
| [app-development.md](./docs/app-development/app-development.md) | Adding apps/libs, deployment, public URLs or npm publishing. |
| [app-readme-pattern.md](./docs/app-readme-pattern.md) | README edits and generated repo counts. |
| [career experience](./notes/personal/career/career-experience.md) | New skill or area (e.g. mobile development) absent from its Skills or contributions: add it. |
| [code-quality-tools.md](./docs/code-quality-tools.md) | Quality tooling; update its inventory when adding/removing a tool. |
| [database-migrations.md](./docs/ci/database-migrations.md) | Database migrations. |
| [fork-identity-inventory.md](./docs/fork-identity-inventory.md) | Making the repo forkable; update when adding or removing a hardcoded account, domain or identity value. |
| [free-tier-infrastructure.md](./docs/infrastructure/free-tier-infrastructure.md) | New cloud services or VM sizing; update the affected allowance row. |
| [git-workflow.md](./docs/git-workflow.md) | Branching, staging, commits, PRs, fresh worktree prep, finished worktree cleanup and syncing main. |
| [github-repo-protection.md](./docs/infrastructure/github-repo-protection.md) | GitHub protection, bypass actors or push rejections. |
| [jellyfin-pi.md](./docs/infrastructure/jellyfin-pi.md) | LAN hardware provisioning via Ansible. |
| [learning-timeline.md](./docs/learning-timeline.md) | Extend the current month when work introduces a new topic. |
| [network-management.md](./docs/infrastructure/network-management.md) | DNS, domains, proxies, tunnels or VPN. |
| [nuance-pattern.md](./docs/nuance-pattern.md) | Any `CONTEXT.md` edit, including root, or recording a non-obvious trap. |
| [refactor-code-cleanup.md](./docs/refactor-code-cleanup.md) | Diff cleanup checklist. |
| [repo-operations.md](./docs/repo-operations.md) | Infrastructure inventory, persistence, backups, local stack and service auth. |
| [secret-management.md](./docs/infrastructure/secret-management.md) | Secrets, local `.env`/`.tfvars` or Terraform GitHub tokens; update its secret inventory as secrets change. |
| [technical-overview.md](./docs/technical-overview.md) | Adding or relocating an implementation technique (microservices, micro-frontends, event-driven, agentic sandboxing, multi-tenancy) or the apps/libs using it; served on project-overview's Technical Overview page. |
| [terraform.md](./docs/ci/terraform.md) | Infrastructure changes, local applies and drift detection. |
| [todo-pattern.md](./docs/todo-pattern.md) | [TODO.md](./TODO.md) backlog edits and the id contract. |
| [upptime.md](./docs/infrastructure/upptime.md) | Monitoring configuration and its isolated repository. |
| [workflow-conventions.md](./docs/ci/workflow-conventions.md) | Workflow changes, including agentic run summaries. |

## Dev Tooling

### Root Scripts Conventions

- Put useful infrastructure commands in the root `package.json`.
- Keep [docs/cheatsheet.md](./docs/cheatsheet.md) in sync with root scripts and [docs/cheatsheet-aliases.md](./docs/cheatsheet-aliases.md) with aliases/functions under `setup/dotfiles/`. Edit the Markdown sources: `scripts/node/cheatsheet.mjs` parses their fenced block (header lines, then `  command  description` rows) to browse and run them.

### Toolchain

Tool versions belong in root `mise.toml` (Node in `.nvmrc`), not Homebrew. Run `mise install` from the repo root.

## CI

Never add GitHub Actions repo secrets; remove unused ones. Only `GCP_SERVICE_ACCOUNT` and `GCP_WORKLOAD_IDENTITY_PROVIDER` are required; other credentials come from GCP Secret Manager or Vault. Workflow requirements live in [workflow-conventions.md](./docs/ci/workflow-conventions.md).

## App Development

- Prefer HTTP consts from `@vigilant-broccoli/common-js` (`HTTP_METHOD`, `HTTP_HEADERS`, `HTTP_STATUS_CODES`).
- Link and personal data libs are split public/private, enforced by `visibility:public`/`visibility:private` tags in `@nx/enforce-module-boundaries`; tag every app with a publicly served client bundle `visibility:public`. Which lib a link belongs in: [Choosing a home](./docs/app-development/app-development.md#choosing-a-home).
- Prefer `getEnvironmentVariable` from `@vigilant-broccoli/common-node` for server environment variables. Client-side Next.js variables require direct `process.env.NEXT_PUBLIC_*` access for build-time inlining.
- App/lib dependencies already pinned in the workspace root must mirror its caret range; no `"*"` or divergent pins. pnpm re-resolves an importer only when its own specifier changes, so a stray copy drifts after root bumps and surfaces as confusing duplicate-type errors (e.g. incompatible `FastifyInstance` types). Do not force Fly service dependencies through `pnpm-workspace.yaml` overrides: pruned installs fail. Published React libs (`nx-release-publish`) declare `react` only in `peerDependencies` with a major range (`^19`), never in `dependencies`: a root-mirrored exact pin there gives npm consumers a second React copy ("Invalid hook call"). Pin-drift alignment ignores `peerDependencies`, so never move `react` back to satisfy it.
- An app that reads environment variables commits a `.env*` example file listing them. Adding, renaming or removing an app's committed `.env*` example file updates that app's README `## Environment` section in the same change; see [app-readme-pattern.md](./docs/app-readme-pattern.md#apps-and-publishable-libs).
- A new third-party API or key lands with its operational coverage in the same change: a Vault row in [secret-management.md](./docs/infrastructure/secret-management.md) plus the `.env.example` entry; a `test-smoke-api-keys` step using the cheapest authenticated GET (never a billable call); a [free-tier-infrastructure.md](./docs/infrastructure/free-tier-infrastructure.md) row with its limits; the vendor's billing and keys pages in the `public-links` quick links; and a `cron-check-<vendor>-quota` workflow modelled on `cron-check-elevenlabs-quota` when the vendor exposes a usage or balance API. When it exposes none (Cartesia), say "no usage API" in the free-tier row instead of skipping silently.
- New or changed public URLs require synchronized Upptime entries, project-overview cards and browser quick links for every environment and demo; follow [public URL registration](./docs/app-development/app-development.md#deployment).

### UI

Read [ui-app-pattern.md](./docs/app-development/ui/ui-app-pattern.md) before UI app work; it links the deployment and auth patterns.

Never use native browser dialogs (`window.confirm`, `alert`, `prompt`) unless explicitly told to; use react-lib's `DeleteItemConfirmationDialog` or another in-app confirmation dialog.

Every inline search or filter field uses react-lib's `SearchInput` with `value` and `onClear` wired to the state that empties the query, never a bare `Input` or raw `<input>`; palette dialogs keep `SearchDialog`/`SearchTrigger`. Sizing and ref details: [search-input.md](./projects/nx-workspace/libs/@vigilant-broccoli/react-lib/docs/features/search-input.md).

Build task and checklist UIs on react-lib-checklist's `CheckList` and follow its [completion contract](./projects/nx-workspace/libs/@vigilant-broccoli/react-lib-checklist/docs/features/checklist-completion.md#consumer-contract): mount after first load, stable ids or `transitionFromId`, optimistic updates with `isRemoving` while pending, rollback on failure, and row deletion through the ellipsis menu (`onDeleteItem`, extra commands in `itemActions`).

Give every `TabsTrigger` a leading lucide icon (`<Icon size={16} />` with `className="gap-2"`, as on Hearth's home page) when adding or changing tabs, unless told not to.

Theme control is react-lib's `ThemeProvider` plus `ThemePreferenceControl` (System/Light/Dark) on the app's settings page, as in Hearth, Job Hunt and the component library's `/settings`; never add sidebar/navbar dark-mode toggles, two-state buttons or app-specific theme contexts.

### API

Read [fly-service-pattern.md](./docs/app-development/api/deployment/fly-service-pattern.md) before changing Fly services (`apps/api/*`), smoke targets, Fly configs or image delivery. Services expose `/docs` through `createDocsPlugin` from `@vigilant-broccoli/fastify`. Keep the `createSwaggerSpec` in `src/libs/swagger.ts` (`src/swagger.ts` for email services) in sync with route paths, methods, request/response shapes and auth.

### Documentation

- Keep requested Markdown-table content in the table with no surrounding prose unless requested, including a lead-in sentence that restates, introduces or summarizes the table; keep only prose that adds facts the table cannot hold.
- Alphabetize unordered tables by their first column. Preserve meaningful order for steps, progressions, diagram labels and fixed side-by-side comparisons whose heading names the order.
- Check relative links and section anchors after moving files or renaming headings.
- This file and Doc Map documents with at least three `##` sections need a `## Table of Contents` after the one-line purpose. Derive it from headings in document order, nesting `###` entries and ignoring fenced examples; rebuild it when headings change and add a missing one when touching a listed doc. READMEs follow [app-readme-pattern.md](./docs/app-readme-pattern.md); notes follow [notes/CONTEXT.md](./notes/CONTEXT.md). Do not add ToCs to unrelated files.
- Feature docs belong in `docs/features/<feature>.md` (a `<feature>/` folder only when it needs several files) under the owning app/lib. Only features spanning apps belong in `projects/nx-workspace/docs/features/`.
- When changing a cloud service or its usage, update its notes/docs `## Free Tier` section with the limits.

## Git

- Never commit or push unless explicitly instructed. Never force-push, skip hooks or amend existing commits.
- Stage only files created or edited in this session; never `git add -A`, `git add .`, or files already modified/untracked before the session.
- Prepare a fresh worktree before its first commit (install, generated files, commit verification): [Fresh Worktree Prep](./docs/git-workflow.md#fresh-worktree-prep).
- When you hit repeatable tooling friction (a hook, build or publish step that fails for a non-obvious reason, or a workaround you had to rediscover), record the fix in its owning doc or `## Nuances`, and tell the user about it in your reply. If the proper fix is out of scope for the task, offer a TODO row ([todo-pattern.md](./docs/todo-pattern.md)) rather than leaving it only in the conversation.
- Treat the checkout as shared unless provably exclusive; if not provable, use a separate worktree off fresh `origin/main` with only your changes. Establish ownership before branching, staging, committing, stashing or switching branches. Never stash in a shared or uncertain checkout. If others' work is staged, commit only your paths with `git commit -m "<message>" -- <your paths>`.

## Responses

- Be concise: no preamble, no restating the request, no closing recap of what was just said.
- Do not apologize; state the correction and continue.
- Read files with `grep -n` or line ranges before reading them whole; don't `cat` several files in one call.

## Coding Conventions

- Prefer functional patterns over OOP and consts over string literals. Add error handling only when explicitly needed.
- Do not write tests unless explicitly asked.
- Never create import cycles; `import/no-cycle` fails lint. Inside a lib, import from the sibling module, never from the lib's own `index.ts`.
- Comments should explain non-obvious reasons, constraints or traps. Remove redundant comments and generator scaffolding when touching a file. Preserve comments that are an empty block's sole body, and `TODO`/`FIXME`/lint directives.
- Never prefix Bash commands with `cd <dir> &&` or `cd <dir>;`; compound commands trigger permission prompts. Use absolute paths, `git -C <dir>`, `pnpm nx run <project>:<target>` or `pnpm --filter`.
- Change files with the Edit tool, not `python3 -` or `sed -i`; reserve Python for read-only analysis.
- Prefer the Grep tool over shell `grep`, and quote glob arguments (zsh errors with `no matches found` on unquoted globs).
