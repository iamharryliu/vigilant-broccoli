# Page navigation

Non-obvious routing and data-source details for project-overview. Routes live in `src/app/app.tsx`, breadcrumbs in `src/app/consts/breadcrumbs.ts` and the app and demo detail pages in `src/app/consts/webApplications.json`; keep this doc in sync when those change.

## Table of Contents

- [Routing](#routing)
- [Hosts](#hosts)
- [Deployments, status, repo timeline and project graph](#deployments-status-repo-timeline-and-project-graph)
- [Open source](#open-source)
- [Web applications and API services](#web-applications-and-api-services)
- [Search](#search)
- [Header and scrolling](#header-and-scrolling)
- [Games](#games)
  - [Activation](#activation)

## Routing

- `app.tsx` uses `BrowserRouter` (`basename` is `import.meta.env.BASE_URL`), so routes are plain paths such as `/status`; there is no `#/` routing.
- A path that is not a built file must still serve `index.html`. GitHub Pages does that through `404.html`, which `deploy-github-pages` copies from `index.html`; Cloudflare Pages serves `index.html` for unknown paths on its own as long as the staged directory has no `404.html`, so `stage-cloudflare-pages` must never copy one. The `status-proxy` Worker passes paths through, so the status and deployments hosts need no rewrite.
- `LegacyHashRedirect` rewrites old `/#/route?query` links to `/route?query`, keeping bookmarks and shared links working. Plain in-page heading anchors such as `#stack` are untouched.
- `/technical-overview` renders `docs/technical-overview.md` from `raw.githubusercontent.com` (main) through `ReadmePage`, like `/changelog`; its home card sits above the Changelog card, and the Repo Timeline card closes the repository section.
- Fetched data and assets resolve against `import.meta.env.BASE_URL`, never a relative URL, because a deep path would otherwise break them.

## Hosts

- `status.vigilant-broccoli.app` — the same `StatusPage` at the host root. `app.tsx` picks the status route table when `window.location.hostname` is `STATUS_HOST` (`src/app/consts/hosts.ts`); other paths redirect to `/`. The Home breadcrumb and any other project-overview link there are explicit `https://projects.vigilant-broccoli.app/…` URLs, built with `toProjectsUrl`.
- `deployments.vigilant-broccoli.app` — `DeploymentsPage` at the host root. `app.tsx` picks the deployments route table when the hostname is `DEPLOYMENTS_HOST`; other paths redirect to `/`, and the Home breadcrumb is a `toProjectsUrl` link. Details: [deployments-page.md](./deployments-page.md).
- `career.harryliu.dev` — `CareerPage` at the host root (cards: Resume → `harryliu.dev/resume`, Personal Software Career Experience, `projects.vigilant-broccoli.app`, `harryliu.dev`, GitHub, LinkedIn). `app.tsx` picks the career route table when the hostname is `CAREER_HOST`; other hash routes redirect to `/`.
  - `/personal-software-career-experience` — renders `notes/personal/career/career-experience.md` from `raw.githubusercontent.com`; its breadcrumb returns to the career root.

## Deployments, status, repo timeline and project graph

- `/status` — service health grouped by Production / Staging / Demo / Personal Apps from `iamharryliu/uptime`; unavailable monitoring data displays an error. Each service row shows 24h/7d/30d/1y uptime, a 30-day downtime strip and the response time from `summary.json`. A "Full uptime history" card links to `uptime.vigilant-broccoli.app` (the Upptime site), and GitHub Actions badges for both repositories follow the list.
- `/deployments` — open PRs with a deployed Cloudflare Pages preview (also the root of `deployments.vigilant-broccoli.app`), linked from the home page's Monitoring section, which also has external cards to the repository's `/pulls` and `/actions` on GitHub; see [deployments-page.md](./deployments-page.md).
- `/repo-timeline` — lines of code, commits, PRs merged, lines added/deleted per day / month / year, shown as a horizontally scrollable bar chart or as react-lib's `ScrollTimeline`. Data is `public/repo-timeline.json`, generated from `git log --numstat` by the `generate-repo-timeline` target (`scripts/generate-repo-timeline.ts`, lockfiles and >100K-line single-file changes excluded) and copied into `_site` on each Pages deploy.
- `/project-graph` — Nx project dependency graph plus README-declared app embeds and API calls, linked from the home page's first card group next to Repo Timeline. Data is `public/project-graph.json` from the `generate-project-graph` target, copied into `_site` the same way. The selected project's detail panel links to its web application, npm package, lib or API service page on this site; see [project-graph.md](./project-graph.md).

## Open source

The home page's Packages & Images section links straight to GitHub, Docker Hub, npm and Libs; these lists live at `/github`, `/docker`, `/npm` and `/libs`, and each breadcrumb returns home. Legacy `/open-source/*` links redirect with the prefix stripped (`/open-source` itself to `/`).

- `/github` — all public `iamharryliu` repositories, fetched from the paginated GitHub API. `/github/:repo` fetches the README through the GitHub API from the default branch, with a link to the repository; loading, empty and fetch errors are displayed.
- `/docker` renders one card per entry in `src/app/consts/dockerImages.json`, titled by the image slug with its `DOCKER_IMAGES_PAGE.<IMAGE>.DESCRIPTION` string; `scripts/node/repo-stats.mjs` fails when that registry differs from the `iamharryliu/*` images the repo's targets and workflows push.
- `/docker/:image` — README fetched from this repo's app README (vb-express uses its `docs/features/self-hosting.md`) via `raw.githubusercontent.com`: Docker Hub itself has no description set and its API has no CORS support for browser fetches, so content can't come from Docker Hub directly. Links out to the image's Docker Hub page.
- `/npm/:pkg` — README fetched from `registry.npmjs.org`, links out to the npm package.
- `/libs` — one card per lib in `public/project-graph.json` (so private libs never appear), described by its Nx tags, linked from Packages & Images after npm. `/libs/:lib` (the short package name, e.g. `/libs/react-lib`) renders that lib's `README.md` from `raw.githubusercontent.com` (main) with a link to it on GitHub.

## Web applications and API services

- `/web-applications/gravity-guy` and `/web-applications/gravity-guy-staging` — production at `gravity-guy.vigilant-broccoli.app` and protected staging Vercel deployments of the browser-local runner; both details use Gravity Guy's README.
- `/web-applications/bookmarks` — Bookmarks detail links to `bookmarks.vigilant-broccoli.app`, a browser-local bookmark manager.
- `/web-applications/:app` — app or demo detail with an Open application card above its README, fetched from `raw.githubusercontent.com`; Career uses the project-overview README. Apps with `stagingHref` also show an Open staging application card to the gated custom hostname. Owner-only apps (Chat, Local Manager, Mobile Manager, Web Terminal, Sandbox) are listed in a Private section after Demo; their cards still land on the gated or local-only hosts. Only registered apps have cards and detail pages; removing a registry entry removes both.
- `/api-services/:service` — Swagger UI rendered in-app against a spec published at build time to `public/openapi/<service>.json` by the `generate-openapi` target (`scripts/generate-openapi-specs.ts`). All five services (llm-service, bucket-service, email-service, email-subscription-service, employee-handler) are private-only (the first four are private Fly apps; employee-handler is a library-hosted contract with no public `/docs`), so this page is the only way to browse them. The employee-handler spec is generated from the zod contract in `libs/@vigilant-broccoli/employee-handler`, whose sources are `generate-openapi` inputs. Swagger UI itself loads from a pinned jsDelivr CDN rather than bundling `swagger-ui-dist`.

The Job Hunt demo card opens the public, read-only sample deployment at `demo-job-hunt-next.vercel.app`; its detail page uses Job Hunt's README.

## Search

- `/` opens `SearchDialog` (`src/app/components/SearchDialog.tsx`, a thin wrapper over react-lib's [`SearchDialog`](../../../../../libs/@vigilant-broccoli/react-lib/docs/features/search-dialog.md)), mounted once in `ProjectsRoutes` only (as `SearchProvider`, which also exposes the open callback through `search-context.ts`; `SearchButton`, react-lib's `SearchTrigger` (search icon, placeholder text and a `/` hint from `sm` up, icon-only below) at the right end of the Home and `PageHeader` rows, opens it and renders nothing on the other hosts); the status, deployments, career and games host tables render single pages and have no search. `useFocusSearchShortcut` ignores text entry, open dialogs, modifier combos and IME composition.
- `buildSearchEntries` (`src/app/consts/searchEntries.ts`) derives entries from the route consts, `webApplications.json`, `dockerImages.json`, `npmPackages.ts` and `apiServices.ts`, titled from `en.json`. Every entry has a `type` (`SEARCH_TYPE.*`: Page, Web application, Game, Docker image, npm package, Lib, API service, GitHub repo) shown as a badge and matched as a word, so `application hearth` or `npm common` narrows by kind. `SearchProvider` fetches the GitHub repos (`fetchGithubRepos`, the unauthenticated API, so it is rate limited) and the project graph's libs (`fetchGraphLibs`) once, the first time the dialog opens, and appends `buildLibSearchEntries` and `buildGithubSearchEntries`; a failed fetch silently leaves those entries out. Games link to their direct hosts (external, via `window.location`); everything else uses `useNavigate`. Game apps are excluded from the web applications entries to avoid duplicates.
- Matching uses react-lib's `tokens` mode: each space-separated word is matched on its own, in any order, against the title or type (fuzzy) or the description (substring), ranked by score; ArrowUp/ArrowDown move the active result, Enter opens it and Escape closes. The list height is measured with a `ResizeObserver` and transitioned so the dialog expands and contracts as results change; animations are disabled under `prefers-reduced-motion`.

## Header and scrolling

- `StickyHeader` (used by Home and `PageHeader`) pins the title row at the top; a gradient fades content passing under it, shown only once `window.scrollY > 0` so the first row is never dimmed at the top. The full-height pages (Repo Timeline, Project Graph) scroll internally, so the fade never shows there.
- The header carries its own top padding and `PAGE_CLASS`/`VIEWPORT_PAGE_CLASS` use `pt-3`: a sticky element cannot leave its parent's content box, so a negative top margin is clamped and the header ends up covering the first row of content.
- `BackToTopButton` (react-lib) is mounted once in `App`, so every page and host gets it; it listens to window scroll and therefore never appears on the full-height pages.

## Games

- `/games` shows production Balloono, Gravity Guy and Waiting Games, sorted by translated title, with direct play cards. `/games/:app` README pages remain available by route.
- Membership is the `game: true` flag on entries in the shared applications registry; demos, staging duplicates and the Games portal itself are excluded. The full applications and demo lists retain their existing detail behavior.
- Home links to Games; the Games breadcrumb returns to Home.
- `games.vigilant-broccoli.app` serves Games at `/` and `/games`; `/games/:app` keeps README navigation on this host, with Games as its local breadcrumb parent and Home linking to the projects host. Unknown paths return to root.
- The Games portal also appears in the full applications registry and shared browser quick links, with a production Upptime check.

### Activation

- After merge, wait for the main project-overview GitHub Pages deployment, then verify `https://projects.vigilant-broccoli.app/games`.
- From an authenticated local checkout run `pnpm tf:plan`; review the plan for `cloudflare_workers_custom_domain.games` and exclude unrelated drift before running `pnpm tf:apply`. The custom domain provisions DNS/TLS on the existing Worker; no new app or Worker script is needed.
- Verify HTTPS at `https://games.vigilant-broccoli.app/`, `/games`, a game About page and its breadcrumbs; open all three production games. Confirm status, career and deployments roots still render correctly.
- Confirm the Upptime configuration sync and production-games check after merge; no provider dashboard edits are needed.
