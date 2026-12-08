# PR preview

Every pull request that affects Tasks gets a preview at `pr-<n>.preview-tasks-next.pages.dev`, listed on the Deployments page and the manager apps' Preview Deployments pages like the other previews. It is a static, browser-only copy of the app: visitors can use the list and Kanban board, and every task stays in their own browser (Local storage). Nothing is sent to a server, so the preview needs no Supabase, Google or embedder settings.

## Build

`nx run tasks-next:build:preview` runs `scripts/build-preview.mjs`, which copies the app to a throwaway sibling directory, removes what a static export cannot hold (the proxy, `/api`, the runtime-config route and the `/auth`, `/embed`, `/login` and `/settings` pages) and runs `next build` there with `NEXT_PUBLIC_TASKS_PREVIEW=true` and `output: 'export'`. The copy is deleted afterwards, so the working tree is never touched. The export lands in `dist/apps/ui/tasks-next-preview`.

`NEXT_PUBLIC_TASKS_PREVIEW` is read through `IS_PREVIEW` (`libs/preview-mode.ts`) and:

- pins the storage mode to Local, so Google and Database tasks are unreachable even if a visitor edits localStorage;
- hides the storage select and the settings button and shows a notice that tasks stay in the browser;
- makes `libs/client-runtime-config.ts` return placeholder values and skips the `/runtime-config.js` script, since the preview has no server to serve it.

## Deployment

`deploy:preview`, `ensure-cf-project:preview` and `prune-deployments:preview` follow the [PR previews](../../../../../../../docs/app-development/ui/deployment/cloudflare-pages-deploy-pattern.md#pr-previews) pattern against the `preview-tasks-next` Pages project. The existing `deploy-preview` workflow discovers the trio, so no workflow changes are needed. Staging and production keep the full Vercel app and the self-hostable Docker image.

## Free Tier

The preview adds one Cloudflare Pages project, `preview-tasks-next`, on the existing account; it uses no database, storage or paid API. See the Cloudflare Pages row in [free-tier-infrastructure.md](../../../../../../../docs/infrastructure/free-tier-infrastructure.md).
