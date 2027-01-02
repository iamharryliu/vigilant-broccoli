# Agent Context — projects/nx-workspace

## Table of Contents

- [Nuances](#nuances)
  - [A `react-lib` component renders unstyled in an app that never scanned it](#a-react-lib-component-renders-unstyled-in-an-app-that-never-scanned-it)
  - [The two link surfaces share one section structure and drift silently](#the-two-link-surfaces-share-one-section-structure-and-drift-silently)
  - [Nx formatting must not hand the agent symlinks to Prettier](#nx-formatting-must-not-hand-the-agent-symlinks-to-prettier)
  - [Next.js workspace-root inference warnings are accepted](#nextjs-workspace-root-inference-warnings-are-accepted)
  - [`fileReplacements` in a Vite app's `project.json` is ignored](#filereplacements-in-a-vite-apps-projectjson-is-ignored)
  - [Client fetches in a `basePath` zone app need the basePath prefix](#client-fetches-in-a-basepath-zone-app-need-the-basepath-prefix)
  - [Zone apps depend on `local-manager-next` for prefix, sign-in and deploy order](#zone-apps-depend-on-local-manager-next-for-prefix-sign-in-and-deploy-order)
  - [Next.js `typecheck` fails with TS6053 when run beside its own `build`](#nextjs-typecheck-fails-with-ts6053-when-run-beside-its-own-build)
  - [`ERR_PNPM_NO_MATURE_MATCHING_VERSION` means the requested release is under a day old](#err_pnpm_no_mature_matching_version-means-the-requested-release-is-under-a-day-old)
  - [A `typecheck` target with only `dependsOn` is a silent no-op](#a-typecheck-target-with-only-dependson-is-a-silent-no-op)

## Nuances

### A `react-lib` component renders unstyled in an app that never scanned it

When an app starts importing an internal UI lib, add its `src/**` glob to the app's Tailwind `content`. Classes used only by that lib otherwise disappear silently from the CSS; build and lint still pass.

### The two link surfaces share one section structure and drift silently

When editing one of these, check both; their URLs are shared but their section structures are not:

- `apps/ui/personal-website-react/src/app/content/about.md` (also the GitHub profile README).
- `apps/ui/personal-website-react/src/app/components/pages/link-tree.page.tsx` (`LINK_TREE_SECTIONS`).

Keep matching links under the same headings and order: Personal, Contact, Address, Career, Software, Business, Community, Interests and Hobbies. Exceptions: Maps is `about.md`-only, and no surface links to itself.

Use `libs/@harry/personal/src/index.ts` for URLs; manually check `about.md` against those consts because Markdown cannot import them.

### Nx formatting must not hand the agent symlinks to Prettier

Prettier rejects explicitly passed symlinks ("Explicitly specified pattern is a symbolic link", exit 2) before applying `.prettierignore`. `nx format` drops paths matched by this workspace's `.gitignore` or `.nxignore`, so keep `AGENTS.md` in `.nxignore`. Do not move it back to `.gitignore`: `git add -A` (the agent runners' staging) skips a new ignored adapter, which then fails the pre-commit `Verify agent adapters` check. Format `CONTEXT.md` sources; the root hook filters symlinks in `scripts/shell/format-staged.sh`.

### Next.js workspace-root inference warnings are accepted

The root and workspace `pnpm-lock.yaml` files trigger Next.js's "Next.js inferred your workspace root, but it may not be correct" warning. Keep both lockfiles and current configs; do not add `outputFileTracingRoot`/`turbopack.root` or reopen TODO `1f0a7e` solely to silence the warning.

Revisit only for a reproduced build, file-tracing or deployed-dependency failure attributable to inference. Check the affected app's build/deploy.

### `fileReplacements` in a Vite app's `project.json` is ignored

`@nx/vite/plugin` infers plain `vite build`, which ignores `fileReplacements` and can silently bake staging URLs into production. `calendars`, `cloud-8-skate-react` and `personal-website-react` use `mode: production-env` plus an environment-module alias in `vite.config.mts`. Verify the expected host in built `assets/*.js`, not just `project.json`.

### Client fetches in a `basePath` zone app need the basePath prefix

Next prepends `basePath` to links and assets but not to `fetch('/api/...')`. In the zone apps served under `local-manager-next`'s origin (`cloud-services-next`, `local-services-next`, `music-next`), every endpoint in `src/app/constants/api-endpoints.ts` goes through `withBasePath`; a bare `/api/...` URL would hit `local-manager-next`'s routes and fail with 404 or 401.

### Zone apps depend on `local-manager-next` for prefix, sign-in and deploy order

Each zone app's `basePath` is rewritten by `local-manager-next` to its local port and iframed there; it has no hostname of its own and nothing is registered as a public URL. Keep the prefix identical in the zone's `next.config.js`, the manager's `next.config.js` path constant and the embedding page, and deploy through `pnpm deploy:local`, which reloads the zone before the manager.

Sign-in happens in `local-manager-next`. The zone's `libs/auth.ts` builds a Supabase client on the same project, so it reads the session the manager stored in this origin's `localStorage`; opening a zone standalone without a session returns 401 from the `/api` routes `src/proxy.ts` guards.

### Next.js `typecheck` fails with TS6053 when run beside its own `build`

A Next app whose `tsconfig.json` includes `dist/apps/<app>/.next/types/**/*.ts` (e.g. `mobile-manager-next`) has no `dependsOn` from `typecheck` to `build`, so `nx run-many -t build,typecheck` can run both at once: `next build` rewrites `.next/types` mid-check and `tsc` reports `TS6053: File '.../.next/types/app/.../route.ts' not found`. It is a race, not a type error; rerun the app's `typecheck` alone after the build finishes.

### `ERR_PNPM_NO_MATURE_MATCHING_VERSION` means the requested release is under a day old

pnpm 11 refuses releases younger than its one-day `minimumReleaseAge`. Without `minimumReleaseAgeStrict: true` in `pnpm-workspace.yaml`, `pnpm add`/`pnpm update` given a version or range only a too-new release satisfies (`pkg@1.2.3`, `pkg@^1.2.3`) appends it and its too-new dependencies to `minimumReleaseAgeExclude`, printing one log line and exiting 0; strict mode prompts on a TTY and fails non-interactively with this error. Keep strict on: lower the specifier to a release older than a day, or run `pnpm update <pkg>` without a version to get the newest mature one. Add an exclude only by hand with a reason, as for `verdaccio`.

### A `typecheck` target with only `dependsOn` is a silent no-op

When no plugin infers `typecheck` for a project, a `project.json` entry holding only `dependsOn` resolves to `nx:noop`: it runs the dependencies and reports success without type-checking. Hearth's did, so a bad prop passed `hearth:typecheck` locally and failed only in CI's `hearth:build` (`next build` type-checks). Give such a target `nx:run-commands` with `tsc --noEmit -p tsconfig.json`, as `mobile-manager-next` and Hearth do, and confirm with `pnpm nx show project <app> --json` that its executor is not `nx:noop`.
