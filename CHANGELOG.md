# Changelog

One collapsible section per month, newest first. Agentic pull requests add their own bullet when they change behavior, and `cron-agentic-pr-create-changelog` folds each week's merged pull requests into the current month, tidying those bullets and covering the rest; review entries in its PR and never edit the markers. Months before 2026-07 were reconstructed from commit history, from before work landed through pull requests.

<!-- changelog-through: 8a2e7ddb464bc29461f3eca7994a4a34af698ae7 -->
<!-- changelog-entries -->

<details>
<summary>January 2027</summary>

### component-library

- A new Calendar Agenda entry under `react-lib-calendar` shows the phone agenda with sample events covering overnight, multi-day and all-day cases. ([#2070](https://github.com/iamharryliu/vigilant-broccoli/pull/2070))

### hearth

- Managing a home's members no longer fails silently: accepting an invite from the topbar bell adds the home to the switcher and opens it, a just-invited member can be removed or re-roled straight away, invalid or duplicate invites, failed role changes, removals, renames and home creation show an error instead of looking saved, a renamed home updates the switcher at once, and an invite whose email fails to send says so. ([#2074](https://github.com/iamharryliu/vigilant-broccoli/pull/2074))

### local-manager-next

- The Tickets page's status selects show each status's color dot beside the option and the selected value, and the App, Status and Type filters have visible labels. ([#2078](https://github.com/iamharryliu/vigilant-broccoli/pull/2078))

### mobile-manager-next

- The phone agenda now matches Google Calendar's agenda: all-day events no longer land a day early west of UTC, an event running past midnight shows its start time and then "Until <end>" the next day instead of two all-day rows, today's finished events stay listed, past days of ongoing events are hidden, and timed rows show start–end. ([#2070](https://github.com/iamharryliu/vigilant-broccoli/pull/2070))
- The borderless Tasks tab spans the screen width so its list lines up with the other tabs and each row's highlight is no longer cut off at the left edge. ([#2072](https://github.com/iamharryliu/vigilant-broccoli/pull/2072))

### react-lib

- `DeleteItemConfirmationDialog` closes when the delete fails instead of staying open with an unhandled error, so the caller's error message is visible. ([#2074](https://github.com/iamharryliu/vigilant-broccoli/pull/2074))

### react-lib-language-learning

- Language Settings in mobile-manager-next and local-manager-next can export seen and mastered words and settings to a JSON file and import one on another device, replacing that device's progress after a confirmation. Progress also syncs through the cloud: words learned and mastered on either app show up on the other, and removals and unmarking carry over too. ([#2076](https://github.com/iamharryliu/vigilant-broccoli/pull/2076))

</details>

<details>
<summary>December 2026</summary>

### ci-pr-check

- Pull requests that change Terraform are now checked before merge: a credential-free `terraform-validate` job formats, initializes and validates both Terraform roots, and a `terraform fmt` pre-commit hook rewrites unformatted `.tf`/`.tfvars` files. ([#2003](https://github.com/iamharryliu/vigilant-broccoli/pull/2003))
- Pull requests that open SSH to the internet now fail the `no-public-ssh` pre-commit hook in `ci-pr-check`, and a daily probe checks that the Grafana and Immich VMs' port 22 stays closed, so the tunnel-only SSH cannot regress. ([#1994](https://github.com/iamharryliu/vigilant-broccoli/pull/1994))

### cron-backup

- A nightly age-encrypted copy of both Terraform roots' state now goes to GCS and R2, so losing the state backend no longer loses state; the decryption key stays offline. ([#1923](https://github.com/iamharryliu/vigilant-broccoli/pull/1923))
- The nightly Neon backup uses the Postgres 18 `pg_dump`, so it runs again now that Neon is on Postgres 18. ([#1853](https://github.com/iamharryliu/vigilant-broccoli/pull/1853))

### cron-check-cloudflare-tunnels

- A new daily check lists every Cloudflare tunnel's health and every Access service token's expiry through a read-only Terraform-minted token, keeping one Maintenance TODO row and a single bot PR in step with the result: a degraded tunnel or a token within 30 days of expiry adds the row at P2, a down or inactive tunnel or a token within 7 days raises it to P1, emails and fails the run, and a clean run closes the PR or removes the row, so a dead tunnel (no web app or SSH) or an expiring CI token is caught before something breaks. ([#2007](https://github.com/iamharryliu/vigilant-broccoli/pull/2007))

### cron-dependency-audit-fix

- A new weekly workflow patches high and critical npm advisories in the root, grind-75, nx-workspace and web-terminal lockfiles with in-range bumps and opens one PR listing what was fixed and what still needs a major or an upstream release, so transitive advisories stop piling up between manual sweeps. ([#2023](https://github.com/iamharryliu/vigilant-broccoli/pull/2023))

### cron-dependency-update-minor

- A new weekly workflow applies every in-range minor and patch update in the nx-workspace in one `pnpm update -r` (nx and `@nx/*` excluded) and opens one PR listing the bumps and the majors left for a manual migration, replacing Dependabot's nx-workspace entry, whose one-install-per-dependency runs timed out without ever opening a PR. Dependabot still covers root npm and GitHub Actions. ([#2053](https://github.com/iamharryliu/vigilant-broccoli/pull/2053))
- Exactly pinned dependencies such as `next`, `react` and `eslint` plugins now also get the newest same-major release at least two days old each week, staying exact across the root and the app/lib manifests that mirror them; deliberate holds such as `verdaccio` are listed with their reasons in the PR. ([#2057](https://github.com/iamharryliu/vigilant-broccoli/pull/2057))

### cron-refresh-code-server-github-token

- The code-server GitHub token refresh runs every 10 minutes instead of every 30, so several delayed or dropped scheduled runs no longer let the 1-hour token expire on the VM. ([#1857](https://github.com/iamharryliu/vigilant-broccoli/pull/1857))

### cron-terraform-drift

- The daily drift plan installs the Terraform CLI version pinned in `mise.toml` instead of the latest release, and both Terraform roots require that minor (`~> 1.14.0`). ([#1922](https://github.com/iamharryliu/vigilant-broccoli/pull/1922))

### deploy

- Each push to `main` now gets one Claude security review before anything deploys: a high or critical verdict stops every staging deploy (so it never reaches production) and emails the findings, while any other outcome deploys as before with a note in the run summary. It replaces the advisory per-PR `ci-pr-security-review`, and `gh workflow run deploy -f skip_security_gate=true` deploys a blocked commit after review. The review starts from the last commit the gate cleared, so a push whose run was cancelled or failed open, or a flagged commit under a later clean push, is still reviewed, and pushes touching only workflows, scripts, infrastructure or dependency manifests now run `deploy` too. ([#1864](https://github.com/iamharryliu/vigilant-broccoli/pull/1864))
- Vercel deploys can push another Vault key under an app's env name (`secretAliases` in `deploy-vercel.ts`); when that key is not in Vault yet the deploy warns and pushes the app's usual value instead of an empty one. ([#2037](https://github.com/iamharryliu/vigilant-broccoli/pull/2037))

### agent-sandbox

- Every sandbox agent prompt now says Terraform providers, Vault, live VMs and Cloudflare Access are unreachable, so agents run only `terraform fmt` and leave validation to CI instead of discovering the limit by failing and flagging it in the PR. ([#2003](https://github.com/iamharryliu/vigilant-broccoli/pull/2003))

### agent-skills

- Worktrees, branches and tmux sessions of merged or closed PRs are now swept automatically, and orphaned `vb-pr-*` tmux sessions whose worktree is gone are killed too: `ship-pr`, `local-create-pr-claude`, `local-create-pr-codex` and `local-update-pr-claude` start the new `scripts/shell/prune-merged-worktrees.sh` detached, and `/local-session-cleanup` runs the same script. ([#1975](https://github.com/iamharryliu/vigilant-broccoli/pull/1975), [#1974](https://github.com/iamharryliu/vigilant-broccoli/pull/1974), [#1976](https://github.com/iamharryliu/vigilant-broccoli/pull/1976))
- `local-session-cleanup` also stops whatever listens on port 3000, the shared local dev and demo port, unless a PM2 app or a published Docker port owns it. ([#1970](https://github.com/iamharryliu/vigilant-broccoli/pull/1970))

### test-smoke-backup-restore

- The weekly Neon restore check restores into Postgres 18 with a v18 `psql`, matching the server the dump comes from. ([#1853](https://github.com/iamharryliu/vigilant-broccoli/pull/1853))

### vb-free-vm

- The Vault and WireGuard VM runs as its own service account that can read only its three first-boot secrets and use the Vault unseal key, and Packer image builds run as a service account with no access at all, so a compromised VM can no longer read the Vault root token or every other project secret. CI can also no longer act as the default compute service account to launch a VM with project editor rights. ([#1866](https://github.com/iamharryliu/vigilant-broccoli/pull/1866))

### text-tools-ui

- The Text Tools tab in local-manager-next's Dev Dashboard now renders on `localhost` and `127.0.0.1` (ports 1337 and 3000) as well as the internal manager host, because `frame-ancestors` allows those origins. ([#2035](https://github.com/iamharryliu/vigilant-broccoli/pull/2035))

### bookmarks-react

- The Manage page's bookmarklet link is named "Bookmarks - Add page" instead of "Add to Bookmarks", so a dragged bookmark gets a descriptive name. ([#2022](https://github.com/iamharryliu/vigilant-broccoli/pull/2022))
- Bookmarks, Manage Bookmarks and Settings share a page header, and below tablet width the title sits in the top bar. Add bookmark moves from Manage to the right of the Bookmarks title (outline button with a bookmark-plus icon), and an empty list keeps the search and view controls above an icon, the message and an Add bookmark button. ([#1905](https://github.com/iamharryliu/vigilant-broccoli/pull/1905))
- Manage has a Bookmarklet card with a draggable "Add to Bookmarks" link: clicking it on any page opens the app with that page's URL and title ready to add. Export, Import JSON and Clear all bookmarks are now cards, the last in the danger tone. ([#1905](https://github.com/iamharryliu/vigilant-broccoli/pull/1905))
- Settings shows the theme as a card, as in Job Hunt. ([#1905](https://github.com/iamharryliu/vigilant-broccoli/pull/1905))

### calendars

- Opening an event calendar or its Schedule, Week or Month view now shows events in your browser's time zone instead of the calendar's Stockholm zone; the copied link stays zone-free. ([#2039](https://github.com/iamharryliu/vigilant-broccoli/pull/2039))

### chat

- Speech calls vb-express with chat's own key, limited to speech-to-text and text-to-speech, instead of the shared all-service key: deploys and `serve` put Vault's `VB_EXPRESS_API_KEY_CHAT` in the app's `VB_EXPRESS_API_KEY`. ([#2037](https://github.com/iamharryliu/vigilant-broccoli/pull/2037))
- A missing or empty `VB_EXPRESS_API_KEY_CHAT` in Vault now fails the deploy and `serve` instead of silently using the all-service admin key. ([#2042](https://github.com/iamharryliu/vigilant-broccoli/pull/2042))

### chatbot

- The chat history search has an × that clears it. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))

### common-js

- Exports the feedback ticket contract (`FEEDBACK_APP`, `FEEDBACK_TYPE`, `FEEDBACK_LIMITS`, `FeedbackPayload`) and the anti-spam field names shared by react-lib's feedback dialog and feedback-service. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))
- The job application bookmarklet, calendar event bookmarklet and mobile user-agent helpers moved out of `common-js` into the new `@vigilant-broccoli/job-application-bookmarklet`, `@vigilant-broccoli/calendar-event-bookmarklet` and `@vigilant-broccoli/user-agent` libs, so editing one redeploys only the one to three apps that use it instead of 35; `common-js` no longer exports `JOB_APPLICATION_BOOKMARKLET`, `CALENDAR_EVENT_BOOKMARKLET`, `isMobileUserAgent`, `isPhoneUserAgent` or their related types and guards. ([#1965](https://github.com/iamharryliu/vigilant-broccoli/pull/1965))

### context-md

- The Agent Context site no longer offers the Checklist view; notes open as Markdown. ([#1848](https://github.com/iamharryliu/vigilant-broccoli/pull/1848))

### docs-explorer

- `DependencyGraph` takes an optional `detailLink` that shows a link for the selected node in its detail panel. ([#1858](https://github.com/iamharryliu/vigilant-broccoli/pull/1858))
- Markdown views use tighter paragraph, list, heading and code block spacing at desktop width, matching what phones already had. ([#1880](https://github.com/iamharryliu/vigilant-broccoli/pull/1880))
- `DocsViewer` shows the Checklist view mode only with the new `enableChecklist` option (off by default; `docs-md` turns it on). ([#1848](https://github.com/iamharryliu/vigilant-broccoli/pull/1848))
- The docs search and the dependency graph filter both show a search icon and an × that clears them. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- The Edit / Preview toggle keeps the selected option's label on narrow screens. ([#1915](https://github.com/iamharryliu/vigilant-broccoli/pull/1915))

### docs-md

- The editable server's AI edit uses its own LLM-only key instead of the shared all-service key: `docs-md:docker:up` and `serve-editable` put Vault's `VB_EXPRESS_API_KEY_DOCS_MD` in `VB_EXPRESS_API_KEY`. ([#2037](https://github.com/iamharryliu/vigilant-broccoli/pull/2037))
- A missing or empty `VB_EXPRESS_API_KEY_DOCS_MD` in Vault now fails `docs-md:docker:up` and `serve-editable` instead of silently using the all-service admin key. ([#2042](https://github.com/iamharryliu/vigilant-broccoli/pull/2042))

### dotfiles

- `runbackup` copies the backup folders to a drive you pick from a list (with `-n` to preview), and `vbbackup` also saves a Gitea repo dump. ([#1875](https://github.com/iamharryliu/vigilant-broccoli/pull/1875))
- New `/edit-file` skill edits a `.docx` working copy and shows a live LibreOffice PDF preview in macOS Preview, refreshed after every change. ([#1835](https://github.com/iamharryliu/vigilant-broccoli/pull/1835))
- New `/suggest-context` command reads session history for repeated instructions and suggests where to add them as context, without changing any files. ([#1876](https://github.com/iamharryliu/vigilant-broccoli/pull/1876))
- `npmdump`, `npminit` and `npmsync` call Homebrew's npm, so running them inside the repo can no longer overwrite the global npm list with mise's empty one. ([#1968](https://github.com/iamharryliu/vigilant-broccoli/pull/1968))
- `/serve-local` serves against staging and confirms before applying a new migration to the shared database; the new `/serve-local-mock` serves an app's demo mode with in-memory fakes. ([#1907](https://github.com/iamharryliu/vigilant-broccoli/pull/1907))

### entry-directory

- The directory takes an `emptyState` shown, under the search and view controls, when it has no entries; `QuickLinksPanel` passes it through. ([#1905](https://github.com/iamharryliu/vigilant-broccoli/pull/1905))
- The directory search shows a search icon beside its ×. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- A consumer can show a "Copied" message after an entry copies its value, through `onEntryCopy`. ([#1937](https://github.com/iamharryliu/vigilant-broccoli/pull/1937))

### fastify

- Public form endpoints get a reusable anti-spam pattern: `createMinSubmitTimePlugin` rejects submissions sent within 3 seconds of the form opening, `createTurnstilePlugin` checks a Cloudflare Turnstile token only when a secret is configured, and `sanitizeText` strips control and bidirectional-override characters, alongside the existing honeypot and rate limit. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))
- Fly service errors reach Loki at `level=error` as one line each: `console.error` calls (Better Auth included) become single-line JSON with `error` and `stack`, and a request that throws carries its `error` message on its request log line. ([#1961](https://github.com/iamharryliu/vigilant-broccoli/pull/1961))
- Every Fly service request log line and `honeypot_triggered` warning now carries the client `ip` (Fly-Client-IP, shared with the rate limiter), so scanner probes and honeypot hits can be traced to a source; the Honeypot dashboard gains a Top client IPs table and Fastify services a Top client IPs by 4xx table. ([#1980](https://github.com/iamharryliu/vigilant-broccoli/pull/1980))

### feedback-service

- New public Fly service that stores bug, UI and idea tickets from react-lib's feedback dialog in the Supabase `feedback_tickets` table, open only to Hearth, Local Manager and Mobile Manager origins and guarded by a 5-per-minute IP rate limit, a honeypot, a minimum time-to-submit, size limits, an app allowlist, sanitizing and optional Turnstile. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))

### file-explorer

- The toolbar search has an × that clears it. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))

### hearth

- A missing or empty `VB_EXPRESS_API_KEY_HEARTH` in Vault now fails the deploy and `serve:local` instead of silently using the all-service admin key. ([#2042](https://github.com/iamharryliu/vigilant-broccoli/pull/2042))
- Calls vb-express with its own key, limited to LLM, messaging, price tracker, storage and Where Is, instead of the shared all-service key: deploys and `serve:local` put Vault's `VB_EXPRESS_API_KEY_HEARTH` in the app's `VB_EXPRESS_API_KEY`. ([#2037](https://github.com/iamharryliu/vigilant-broccoli/pull/2037))
- Storage Manager moves to `/storage-manager` (old `/where-is` links, including printed QR labels, redirect) and each storage unit's menu has an Add note option: a note with an optional Low supply or Checked out category shows as a badge with a coloured dot beside the storage area; clicking it opens the note with a Remove button. Notes are included in export and import. ([#2024](https://github.com/iamharryliu/vigilant-broccoli/pull/2024))
- A Send feedback row at the bottom of the sidebar, translated in every language, opens a dialog to report a bug, UI problem or idea; the ticket carries the page, browser and recent console errors. Hidden in the demo. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))
- App administrators can email a one-time invite from a new Invites tab on `/admin`: the invitee signs in, gets the Create Home dialog and owns the home they create, after which the invite is used up (it can be revoked or re-sent). ([#1908](https://github.com/iamharryliu/vigilant-broccoli/pull/1908))
- Kitchen Planner now sits above Storage Manager in the sidebar, and Home Settings' General tab titles its Export Data, Import Data and Delete Home rows with a Data heading. ([#1911](https://github.com/iamharryliu/vigilant-broccoli/pull/1911))
- Home Settings no longer has a Data tab: Export Data, Import Data and Delete Home are rows of one group on the General tab. Account Settings groups Language and Theme under App Settings, lists Display Name first as a smaller input, and `/admin` shows a spinner while it loads. ([#1910](https://github.com/iamharryliu/vigilant-broccoli/pull/1910))
- The Kitchen Planner's task search button has an outline and matches the list select's height, the top bar's "Add new home" option no longer repeats its plus sign beside the plus icon, and the whiteboard shows loading lines instead of "Shared family notes..." while it loads. ([#1903](https://github.com/iamharryliu/vigilant-broccoli/pull/1903))
- The Home Tasks, Kitchen Tasks and Grocery List now share a header with the list select, the sort select (an icon with the current mode) and a search button above the progress bar, which only appears once a list has recurring items; the search finds lists and pending tasks across all three and jumps to them, the tasks card drops its border on phones, every list's Edit opens the schedule dialog where a one-off item can be made recurring, and In Season shows Fruits, Vegetables and the Last chance legend as their own cards. One-off items are now recurring tasks with a single occurrence: a migration copies every existing item (with its assignee and completed state) into the task tables and drops `home_list_items`, so Edit works the same on every row, and a completed item can be deleted from the list. ([#1902](https://github.com/iamharryliu/vigilant-broccoli/pull/1902))
- The demo no longer shows "This page couldn't load" after leaving the Kitchen Planner: its stand-in realtime connection now handles the whiteboard's disconnect, presence and session calls. ([#1901](https://github.com/iamharryliu/vigilant-broccoli/pull/1901))
- Only app administrators see ways to add a home: the home picker's Add new home row is hidden for everyone else, and Home Settings tells people with no home to ask an administrator or use an invite link instead of showing the create form. ([#1899](https://github.com/iamharryliu/vigilant-broccoli/pull/1899))
- Hearth has an app administrator role: people listed in a new `app_admins` table get an Administration page at `/admin` (also a sidebar row for them) with Homes and Users tabs, everyone else is redirected home, and only app admins can create homes. Invite emails link to the site the inviter used, and Remove user and Update Member dialogs have a close ×. ([#1898](https://github.com/iamharryliu/vigilant-broccoli/pull/1898))
- The Data tab in Home Settings shows Export Data and Import Data as action cards that open dialogs, the Storage Area, Edit task and Add to Grocery List dialogs, like the task edit dialog in `react-lib-tasks`, end with the shared right-aligned Cancel (with an × icon) and submit buttons, and the Assign dialog titles itself "Assign" with the task text clamped below it instead of in the title. ([#1884](https://github.com/iamharryliu/vigilant-broccoli/pull/1884))
- Home Tasks, Kitchen Tasks and the Grocery List share one task list design, so the Grocery List has recurring items, assignees and Manage tasks. One Tasks selector beside Home's tabs switches between the three lists (the Kitchen Planner opens on Grocery List, with its sort in a row above the input), each option has an icon, the Home Tasks progress reads `n/n recurring`, and the mobile top bar shows the current page's icon beside the menu button. ([#1881](https://github.com/iamharryliu/vigilant-broccoli/pull/1881), [#1883](https://github.com/iamharryliu/vigilant-broccoli/pull/1883), [#1852](https://github.com/iamharryliu/vigilant-broccoli/pull/1852), [#1872](https://github.com/iamharryliu/vigilant-broccoli/pull/1872))
- The Kitchen Planner has a phone view below 1024px and a desktop view above it that fills the screen height, with each tab scrolling inside its own body. The calendar event dialog and the empty Tasks message are translated into every language. ([#1843](https://github.com/iamharryliu/vigilant-broccoli/pull/1843))
- Task rows and each task's ellipsis menu have Assign, Edit and Delete with icons: Edit opens an Edit task dialog (name only for one-off tasks), deleting a recurring task asks first, and assigned rows are highlighted. Manage tasks uses the same row menu, with Import and Export as separate tabs, and the home select shows a marble avatar per home. ([#1845](https://github.com/iamharryliu/vigilant-broccoli/pull/1845))
- Changing a member's role in the Update Member dialog now saves right away instead of being discarded, and promoting someone to admin asks for confirmation first. ([#1859](https://github.com/iamharryliu/vigilant-broccoli/pull/1859))
- Where Is is now Storage Manager, with storage units and storage areas (formerly storage areas and rooms) translated in every language. A room opens a dialog of its storage areas and shows how many it has, and Where Is and Home Settings use the same tab spacing as Home. ([#1880](https://github.com/iamharryliu/vigilant-broccoli/pull/1880), [#1872](https://github.com/iamharryliu/vigilant-broccoli/pull/1872))
- Storage Manager (formerly Where Is) has a Share option in each storage area's menu with a QR code to save, copy, share or print as a dashed-outline label, and a Settings tab that prints every label in rows to cut out. Sidebar search finds its storage areas, rooms and tabs. Recipes, Kitchen Events, Kitchen Projects, Receipt Tracker and Activity Planner moved into a dev-only Dev Sandbox that returns 404 in production. ([#1863](https://github.com/iamharryliu/vigilant-broccoli/pull/1863))
- Every list search (Storage Manager's storage areas and units, Docs, Recipes, Price Tracker and Receipts) shows a search icon and an × that clears it. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- Hearth runs a local demo with `pnpm serve:demo hearth` on bundled sample data, and the demo is published at demo-hearth.vercel.app with its own project-overview card, where a demo user is signed in automatically. ([#1878](https://github.com/iamharryliu/vigilant-broccoli/pull/1878), [#1882](https://github.com/iamharryliu/vigilant-broccoli/pull/1882))

### infrastructure

- `pnpm tf:apply` now creates any missing Cloudflare Pages project before Terraform runs (`pnpm tf:plan` only lists them), so a new or renamed Pages hostname can be applied from its PR branch before merging, with no manual wrangler commands or failed deploy re-run; `verify-staging` points at a missing apply when a hostname does not resolve. ([#2041](https://github.com/iamharryliu/vigilant-broccoli/pull/2041))
- `pnpm jellyfin:local:up` starts a local Jellyfin on port 8096 with the movies folder mounted read-only, with `down`, `logs` and `open` scripts beside it. ([#1886](https://github.com/iamharryliu/vigilant-broccoli/pull/1886))
- Terraform state for both roots moves from HCP Terraform to the versioned GCS bucket `vigilant-broccoli-tf-state`, created by the new `pnpm tf:state:bootstrap` with access limited to the operator and the two CI service accounts; the HCP token, its rotation script and `secret-rotation:tf-cloud` are gone, and `pnpm tf:unlock` now takes the lock ID. ([#1921](https://github.com/iamharryliu/vigilant-broccoli/pull/1921))
- A read-only journal viewer, reachable only by the owner through Cloudflare Access, rebuilds every 15 minutes from the journal repo, so it can be read from any device. ([#1916](https://github.com/iamharryliu/vigilant-broccoli/pull/1916))
- `pnpm secret-rotation:tf` replaces the Terraform credentials that HCP Terraform exposed, and `secret-rotation:all` runs it first. ([#1967](https://github.com/iamharryliu/vigilant-broccoli/pull/1967))
- The `<vm>:reset` scripts for grafana, immich, seafile and code-server rebuild every container except cloudflared, so the SSH session that runs a reset can no longer cut itself off before the containers come back up. ([#2005](https://github.com/iamharryliu/vigilant-broccoli/pull/2005))
- `secret-rotation:flyio` no longer revokes the log shipper's Fly token: `secret-rotation:fly-log-shipper` rotates that token on its own, and `secret-rotation:verify-observability` checks Loki health afterwards. ([#1675](https://github.com/iamharryliu/vigilant-broccoli/pull/1675))

### cloud-services-next

- The Cloud Credentials card also copies the code-server password (the web login and the VM's sudo password), read from Vault when you click copy. ([#2002](https://github.com/iamharryliu/vigilant-broccoli/pull/2002))
- The Terraform card shows whether Application Default Credentials can reach the GCS state bucket and links to it, instead of the HCP Terraform login. ([#1921](https://github.com/iamharryliu/vigilant-broccoli/pull/1921))
- A new Cloud Credentials card on the Cloud Services tab copies the Vault root token (moved out of GCP Management) and the RabbitMQ admin password, each fetched when you click copy, and every Cloud Services API route now answers only to the owner's account (other signed-in users get 403). ([#1900](https://github.com/iamharryliu/vigilant-broccoli/pull/1900))

### component-library

- The Component Library has a Diagram entry to try building workflow charts: add, edit and delete notes and connections, see them as curved arrows left to right or top to bottom (phones start vertical) or grouped by level, zoom in, out and reset from the canvas corner, with edits kept in this browser and a Reset sample action. ([#2010](https://github.com/iamharryliu/vigilant-broccoli/pull/2010))

### job-hunt-next

- Each job posting shows its skills in one Skills section inside the summary card, green for skills you have and red for ones you're missing, with a Have / Missing legend on its title row, instead of separate Matched skills and Gaps blocks side by side. ([#2065](https://github.com/iamharryliu/vigilant-broccoli/pull/2065))
- `/` redirects to the Workflow page and Applications moves to `/applications`. The Workflow page now shows the application and interview process diagram with a stage table linking each stage to its Job Hunt page, and Settings shows theme and language as cards. The capture banners also say how many postings a scan stored for the first time and how many of them fit the current filters. ([#1904](https://github.com/iamharryliu/vigilant-broccoli/pull/1904))

### journal-md

- The local k3s cluster serves an editable journal at `journal.vigilant-broccoli.internal`: the Docs MD editor over your `~/journal` clone, started with `pnpm journal:docker:up` (also part of `deploy:local`, alongside Docs MD). Edits change the working tree only, so commit and push them to Gitea; the deployed journal stays read-only. ([#1944](https://github.com/iamharryliu/vigilant-broccoli/pull/1944))

### leetcode-react

- Grind 75 is renamed LeetCode: the solutions browser moves to `leetcode.vigilant-broccoli.app` (staging at `staging-leetcode.vigilant-broccoli.app`) and the solutions to `projects/leetcode`; the old hosts are dropped with no redirect. ([#2038](https://github.com/iamharryliu/vigilant-broccoli/pull/2038))

### local-manager-next

- Each ticket on the Tickets page has a row menu at the far right with Solve with agent and a confirmed Delete, a labelled Status select, and a card tinted by status (open blue, triaged amber, in progress purple, closed green) with a legend above the filters. The manual Link PR input is gone; the PR is found from the agent run. ([#2066](https://github.com/iamharryliu/vigilant-broccoli/pull/2066))
- The Event calendars tab, Home's Newspaper tab and the `/newspaper` page list their rows in one card with dividers instead of a separate card per row, so more fit on screen. ([#2063](https://github.com/iamharryliu/vigilant-broccoli/pull/2063))
- Opening a tracked or untracked event calendar from the list now shows events in your browser's time zone instead of the calendar's Stockholm zone; the copied link stays zone-free. New calendars are created in UTC instead of Stockholm time. ([#2039](https://github.com/iamharryliu/vigilant-broccoli/pull/2039))
- The API Keys tab is now a table with Name, Key, Email, Services, Last used, Created and a labelled Enabled switch, dates read like "Dec 25, 2026", the create and edit dialogs list services in three columns, and every key, including `legacy-shared`, can be edited or deleted from its row menu. ([#2036](https://github.com/iamharryliu/vigilant-broccoli/pull/2036))
- Creating an event calendar no longer emails you an invite, and each event calendar's menu has a Share action that invites email addresses as viewers or editors and reports the result per address. ([#2018](https://github.com/iamharryliu/vigilant-broccoli/pull/2018))
- A Photography page in the sidebar manages the public photography albums in their own file manager. Uploads there turn HEIC photos into JPEG and shrink every JPEG, PNG and WebP to at most 2000 px on the long edge, so iPhone photos show up in every browser at web size. ([#2025](https://github.com/iamharryliu/vigilant-broccoli/pull/2025))
- The Create calendar event and Calendar - Subscribe bookmarklet links are now named "Calendar - Add event" and "Calendar - Subscribe" instead of "Bookmarklet", so a dragged bookmark needs no renaming. ([#2022](https://github.com/iamharryliu/vigilant-broccoli/pull/2022))
- Each ticket on the Tickets page has a Solve with agent button: you pick GitHub Actions, the local Docker sandbox, the code-server VM or a local Claude tmux session (unsandboxed, behind an extra confirmation), and the server starts it with the ticket quoted as untrusted data, moves the ticket to In progress and keeps the run, with Refresh and Link PR to attach the resulting PR. Nothing starts a solve automatically, and only the owner's account can start, refresh or link one. ([#2020](https://github.com/iamharryliu/vigilant-broccoli/pull/2020))
- A Tickets page in the sidebar lists feedback tickets with app, status and type filters, collapsed console errors and a status control that persists and rolls back on failure. ([#2017](https://github.com/iamharryliu/vigilant-broccoli/pull/2017))
- A Send feedback row in the right sidebar, above Settings, files bug, UI and idea tickets with the page, browser and recent console errors attached. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))
- The quick links include Google Takeout after Google Drive. ([#1856](https://github.com/iamharryliu/vigilant-broccoli/pull/1856))
- The GitHub organization page's repository, member and team searches have an × that clears them. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- The Language Learning page is removed (use Language in mobile-manager-next), and the sidebar has a Notepad link. ([#1885](https://github.com/iamharryliu/vigilant-broccoli/pull/1885))
- The Event Calendars tab shows a spinner while loading and uses the Calendars icon, and the create-event button appears only on the Calendar tab. The Create Event Calendar and Create Calendar Event dialogs have a Manual / Bookmarklet switch that shows the bookmarklet as an action card, and the dialog height animates between them. ([#1915](https://github.com/iamharryliu/vigilant-broccoli/pull/1915))
- A Hardware page (sidebar, Cpu icon) connects to a USB Arduino from Chrome or Edge over Web Serial and charts a photoresistor and a thermistor live over 20 seconds, with a Connect / Disconnect button and an error dialog when the device is lost. ([#1917](https://github.com/iamharryliu/vigilant-broccoli/pull/1917))
- `pnpm serve:demo local-manager-next` runs the dashboard with no Vault, Supabase or Google credentials: it signs in as a fictional user, answers every API call from in-memory sample tasks, notepad, calendars, files and news, gives canned chat replies, and shows a "not available in the demo" notice on Docs, Job Hunt, Music, Hardware, Network Audit, Status, GitHub Manager and the dev-dashboard tabs that need local services. ([#1927](https://github.com/iamharryliu/vigilant-broccoli/pull/1927))
- A Network Audit page embeds a local NetAlertX container (`pnpm network-audit:up`, at `netalertx.vigilant-broccoli.internal`) that inventories every device on the LAN and flags new ones. The Dev Dashboard splits its network cards into a Network tab (the Connection Map) and a Local Network tab, and every dashboard tab has an icon. ([#1928](https://github.com/iamharryliu/vigilant-broccoli/pull/1928))
- Security News is now the Newspaper (`/newspaper`): your subscriptions (today "Our stack": advisories for workspace dependencies, infrastructure the repo runs and provider outages) fill the left column as cards and everything else the right. Home gets a Newspaper tab (Newspaper icon) with only the subscriptions column and a Go to Newspaper page button. ([#1930](https://github.com/iamharryliu/vigilant-broccoli/pull/1930))
- The Dev Dashboard's Local, Network and Local Network tabs are one Local tab. ([#1931](https://github.com/iamharryliu/vigilant-broccoli/pull/1931))
- Home has a Language tab (graduation-cap icon, `/?tab=Language`) like mobile-manager-next's: a word in each chosen language with synonyms, opposite, example sentences, speakers and autoplay, plus Review, Seen and Settings tabs, with a spinner while the first word loads; the demo shows a "not available" notice. The Newspaper cards now fill their column without padding. ([#1932](https://github.com/iamharryliu/vigilant-broccoli/pull/1932))
- Your phone numbers from the journal are quick links that copy the number, under a Phone numbers group in Home's Quick Links tab and the search dialog, and in the mobile manager's Quick Links tab. They are read from the journal repo on Gitea with a read-only token that sees only that repo (or from `~/journal` when it is not set), when the page asks, so they never enter the repo or a bundle, and the demo shows fictional ones. The `/pastebin` page is removed. ([#1937](https://github.com/iamharryliu/vigilant-broccoli/pull/1937))
- The `/newspaper` page and Home's Newspaper tab show a large spinner a third of the way down while the newspaper first loads, instead of "Loading…" text. ([#1941](https://github.com/iamharryliu/vigilant-broccoli/pull/1941))
- Home's Language tab gets the same Review sentence, review order and Seen search and sort changes as mobile-manager-next. ([#1962](https://github.com/iamharryliu/vigilant-broccoli/pull/1962))
- The notifications panel closes when the mouse leaves it and the right sidebar, and a hovered notification highlights and grows slightly over its neighbours without shifting the list. ([#1963](https://github.com/iamharryliu/vigilant-broccoli/pull/1963))
- Web pages on other sites, and requests under a Host name the dashboard does not serve, can no longer call the dashboard's API on 127.0.0.1 from your browser, so a malicious page cannot open apps, send texts or emails, or create API keys through it; those calls now return 403. ([#1983](https://github.com/iamharryliu/vigilant-broccoli/pull/1983), [#1960](https://github.com/iamharryliu/vigilant-broccoli/pull/1960))
- Event calendars synced from web pages and feeds keep each event at its venue's local time, so a Toronto event no longer lands six hours early. Feed links without `.ics` (like `?ical=1`) are read as feeds, and a page describing a repeating night ("every Saturday") becomes one weekly event. A calendar's menu has Clear events to empty it without deleting it, a finished sync shows a toast instead of a line that shifts the card, and syncs no longer fail with "fetch failed" on slow networks. ([#1984](https://github.com/iamharryliu/vigilant-broccoli/pull/1984))
- Settings has an Email Management tab with a signature manager and a Profile Settings tab for your signature details: create, edit and delete signatures from a preset or custom HTML, stored per user in Supabase, and click one to make it your Gmail signature, with edits to the selected one going live straight away. Sign in with Google again once to grant the new Gmail settings permission. A details form (job title, email, phone, website, LinkedIn, GitHub, calendar, photo) fills a new Profile Card preset, and the edit dialog is wider on desktop. ([#1989](https://github.com/iamharryliu/vigilant-broccoli/pull/1989))
- API route failures are logged, so 500s reach the local PM2 error log and Loki, and the background-task poll that runs every 10 seconds per tab is faster. ([#1959](https://github.com/iamharryliu/vigilant-broccoli/pull/1959))

### local-services-next

- The Connection Map opens on the whole world (the Americas left, Europe to Australia right), sized north to south; open connections glow and pulse, the direction filter is a segmented control, and its dropdowns no longer open under the map. A Network Audit card turns the 2-minute LAN sync for NetAlertX on or off and refreshes it on demand, and the Outbound Connections card becomes Local Connections, listing only LAN and loopback peers the map leaves out. ([#1928](https://github.com/iamharryliu/vigilant-broccoli/pull/1928))
- The Local and Network pages are one page that fits the frame's height: IP, disk and speed (with icons), Local Credentials (now also copying the public SSH key and generating secrets), WireGuard, Tailscale and Network Audit in the first column, and This Machine (listening services full height, Docker and PM2 half height each), LAN and Connection Map tabs beside it. The map shows its connection list below it, every card scrolls inside itself, and `next dev` no longer fails to compile the instrumentation hook. ([#1931](https://github.com/iamharryliu/vigilant-broccoli/pull/1931))

### mobile-manager-next

- The Tasks tab no longer draws a border around the task list, so it sits flush with the rest of the page in light and dark mode. ([#2068](https://github.com/iamharryliu/vigilant-broccoli/pull/2068))
- The Newspaper tab lists its items in one card with dividers instead of a separate card per item. ([#2063](https://github.com/iamharryliu/vigilant-broccoli/pull/2063))
- A missing or empty `VB_EXPRESS_API_KEY_MOBILE_MANAGER` in Vault now fails the deploy and `serve` instead of silently using the all-service admin key. ([#2042](https://github.com/iamharryliu/vigilant-broccoli/pull/2042))

- Opening an event calendar or its Schedule, Week or Month view from the Event Calendars tab now shows events in your browser's time zone instead of the calendar's Stockholm zone; the copied link stays zone-free. ([#2039](https://github.com/iamharryliu/vigilant-broccoli/pull/2039))
- Calls vb-express with its own key, limited to calendar, LLM, speech, tasks and text-to-speech, instead of the shared all-service key: deploys and `serve` put Vault's `VB_EXPRESS_API_KEY_MOBILE_MANAGER` in the app's `VB_EXPRESS_API_KEY`. ([#2037](https://github.com/iamharryliu/vigilant-broccoli/pull/2037))
- A Send feedback row in the sidebar footer, above Sign out, files bug, UI and idea tickets with the page, browser and recent console errors attached; on phones it closes the drawer first. Hidden in the demo. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))
- Signing in with Google also asks for the Gmail settings permission, so it no longer replaces the token local-manager-next uses to set your Gmail signature with one that lacks it. ([#1989](https://github.com/iamharryliu/vigilant-broccoli/pull/1989))
- `/apps` opens the Ente Auth and Jellyfin (Swiftfin) iOS apps instead of their web apps, adds Reddit and Shazam under Leisure, and starts Productivity with a Chrome tile, ordered Chrome, Gmail, Proton Mail, Ente Auth. ([#1964](https://github.com/iamharryliu/vigilant-broccoli/pull/1964))
- Language Review sentences work in up to 3 of your review words only when they fit naturally (via `gpt-5.4`), instead of forcing in random ones, and Review goes through your words in a new random order on each visit. The Seen tab has a search box and a Newest / Oldest / A–Z sort, its Clear all button lives only in Settings, and the bottom bar is taller. ([#1962](https://github.com/iamharryliu/vigilant-broccoli/pull/1962))
- The Newspaper tab shows a large spinner a third of the way down the panel while it loads, like the Language tab, instead of "Loading…" text. ([#1940](https://github.com/iamharryliu/vigilant-broccoli/pull/1940))
- `/apps` has an Ente Auth tile under Productivity that opens the Android app or, on iOS and desktop, `auth.ente.com`. ([#1933](https://github.com/iamharryliu/vigilant-broccoli/pull/1933))
- The `/apps` search and the language picker have an × that clears them. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- The Language Settings tab has a Clear all card that empties the seen words, and `/apps` shows five apps per row on narrow screens. ([#1885](https://github.com/iamharryliu/vigilant-broccoli/pull/1885))
- The right sidebar has a Search row with a `/` hint that opens the quick-links search. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- Phones get a bottom bar with Home, Apps and Settings tabs, and the Event Calendars tab uses the Calendars icon; the create-event button appears only on the Calendar tab and the dialog has a Manual / Bookmarklet switch. `/apps` is grouped into Productivity, Utility, Communication (Messenger, WeChat, WhatsApp), Development and Leisure (now with Jellyfin), and Settings uses a theme card and a Sign out card. ([#1915](https://github.com/iamharryliu/vigilant-broccoli/pull/1915))
- A local demo mode (`pnpm serve:demo mobile-manager-next`) signs in as a fictional user and runs every tab, Apps and Settings on bundled sample data with no Vault, Supabase or Google account: tasks, events and the notepad can be edited until the server restarts, and AI and speech features return canned results. ([#1926](https://github.com/iamharryliu/vigilant-broccoli/pull/1926))
- The Security tab is now Newspaper (Newspaper icon) and shows only your subscribed items as cards, now also matching advisories for the workspace's npm dependencies. ([#1930](https://github.com/iamharryliu/vigilant-broccoli/pull/1930))
- The Language tab has a check button that marks a word as mastered, a Review tab that cycles through the seen words you have not mastered with the same view as Learn new words, mastered words marked with a check in the Seen tab, and a spinner while the first word loads. ([#1932](https://github.com/iamharryliu/vigilant-broccoli/pull/1932))

### newspaper

- `@vigilant-broccoli/security-news` is renamed `@vigilant-broccoli/newspaper`: sources belong to sections (security, status), each with its own screen, and subscriptions mark the items a reader follows, so new kinds of sources and filters can be added later. `getNewspaper({ manifest })` matches advisories against the given dependencies, and react-lib-higher-level's `NewspaperList` replaces `SecurityNewsList` with split and subscribed-only layouts. ([#1930](https://github.com/iamharryliu/vigilant-broccoli/pull/1930))

### office-presence-service

- `nx serve:demo office-presence-service` runs the real service in HTTP demo mode locally from a committed `.env.demo`, with an in-memory database and no Vault or Slack credentials; the standalone `serve:mock` page is removed. ([#1879](https://github.com/iamharryliu/vigilant-broccoli/pull/1879))

### office-presence-ui

- `pnpm serve:demo office-presence-ui` runs the demo locally exactly as deployed: the React UI on port 3000 against the demo-mode service on port 3001. ([#1879](https://github.com/iamharryliu/vigilant-broccoli/pull/1879))

### personal-website-react

- The static email signature page and its copy-paste source files are gone, along with the "Email Signature" quick link and the unused phone, mail and avatar images; signatures are now managed in local-manager-next's Feature Sandbox. ([#2012](https://github.com/iamharryliu/vigilant-broccoli/pull/2012))
- `harryliu.dev/cv` serves the same resume PDF as `/resume`. ([#1869](https://github.com/iamharryliu/vigilant-broccoli/pull/1869))
- The resume's titles and experience bullets are reworded for platform engineering roles. ([#1870](https://github.com/iamharryliu/vigilant-broccoli/pull/1870))
- A change to the resume source now rebuilds the site instead of redeploying the cached resume PDF. ([#1873](https://github.com/iamharryliu/vigilant-broccoli/pull/1873))

### photography-react

- A public demo at `demo-photography-react.pages.dev`, also run locally with `pnpm serve:demo photography-react`, shows the gallery on sample albums with no backend; it replaces the dev-only `?mock` query. ([#1924](https://github.com/iamharryliu/vigilant-broccoli/pull/1924))
- The home page opens on every photo in one grid, with a floating switcher at the bottom right to go back to album covers, which now show each album's name and last upload date; album pages replace the back link and heading with an "Albums › name" breadcrumb. ([#2030](https://github.com/iamharryliu/vigilant-broccoli/pull/2030))

### pomodoro-react

- Gentle focus music plays during running focus sessions from three bundled CC0 tracks, with a track choice, volume and on/off in Settings. ([#1913](https://github.com/iamharryliu/vigilant-broccoli/pull/1913))

### project-overview

- Project Graph and Repo Timeline load errors now follow a language switch without refetching, and opening another GitHub repository's README rewrites its relative links for that repository. ([#2045](https://github.com/iamharryliu/vigilant-broccoli/pull/2045))
- Selecting a project in the Project Graph shows a link to its page on the site (web application, npm package, API service or lib); a new Libs section at `/libs` gives every lib on the graph a README page, also in search. ([#1858](https://github.com/iamharryliu/vigilant-broccoli/pull/1858))
- The Project Graph's search is a fuzzy match, its Apps and Libs filter has icons, and a selected project opens in a dialog on phones; the header search is now a field with a `/` hint, the Repo Timeline controls carry icons with the value selector overlaid on the chart, and the home title has a broccoli. ([#1847](https://github.com/iamharryliu/vigilant-broccoli/pull/1847))
- The page header stays pinned while scrolling and content fades out beneath it, and the home page groups its cards under Repository, Monitoring, Packages & Images and Apps & Services; search matches each word in any order against a result's type, title and description (`application hearth`, `npm common`), labels every result with its type and now includes GitHub repositories; a back-to-top button appears after scrolling. ([#1848](https://github.com/iamharryliu/vigilant-broccoli/pull/1848))
- New Technical Overview page lists the techniques the repo uses (architecture, communication, data, CI/CD, reliability and more) and where each is used, with a home card above Changelog; the Repo Timeline card now closes the Repository section. ([#1850](https://github.com/iamharryliu/vigilant-broccoli/pull/1850))

### react-lib

- New `ColorDot`, a small coloured circle for status and category colours, now used by the local-manager, local-services and cloud-services status dots, the network map, Whiteboard's presence list, the calendar lib and Balloono's key bindings editor. ([#2024](https://github.com/iamharryliu/vigilant-broccoli/pull/2024))
- New `FeedbackProvider`: mounts one dialog per app, opened from the app's own entry point through `useOpenFeedback` (undefined when no service URL is set), to send a bug, UI or idea ticket to feedback-service, attaching the page, browser and recent console errors, with a honeypot, submit timing and optional Turnstile. ([#2014](https://github.com/iamharryliu/vigilant-broccoli/pull/2014))
- `AnimatedHeight` no longer clips the bottom of its content when given padding, so the calendar create dialog's bookmarklet card and Gallery, Camera and Voice buttons show in full. ([#1987](https://github.com/iamharryliu/vigilant-broccoli/pull/1987))
- New `Breadcrumb`, a trail of ancestor links ending in the current page, now used by the photography gallery's album page and every project-overview page header. ([#2030](https://github.com/iamharryliu/vigilant-broccoli/pull/2030))
- `Spinner` takes `fill` to take a flex column's remaining height with the spinner a third of the way down, and a new `SPINNER_SIZE.XL` (48px). ([#1940](https://github.com/iamharryliu/vigilant-broccoli/pull/1940))
- New `Spinner` is a rotating loading icon with a screen-reader label, sizes and a `centered` option, and `SettingsGroup` with `SettingsRow` is a bordered list of label and control rows for account and app settings; both have Component Library demos. ([#1910](https://github.com/iamharryliu/vigilant-broccoli/pull/1910))
- New `ThemeSettingCard` is the settings row for the System, Light and Dark theme choice, with icon-only options on mobile; Job Hunt and Bookmarks use it. ([#1905](https://github.com/iamharryliu/vigilant-broccoli/pull/1905))
- `ActionCard`'s main action is optional, so a card can hold only `extraActions`, such as a setting's control. ([#1904](https://github.com/iamharryliu/vigilant-broccoli/pull/1904))
- `ActionCard` takes `content`, `contentOpen` and `contentId` to expand content beneath its heading row, and `SyncedTextEditor` shows skeleton lines instead of its placeholder while loading. ([#1903](https://github.com/iamharryliu/vigilant-broccoli/pull/1903))
- `Select` takes an `icon` shown left of its value and `SortSelect` an `iconLabel` that swaps the "Sort:" text for a sort icon, `CardContainer` takes `plainOnMobile` to drop its border and padding below `md`, and `ActionCard` takes `extraActions` and `actionProps` for a second button and disclosure attributes. ([#1902](https://github.com/iamharryliu/vigilant-broccoli/pull/1902))
- Delete confirmation dialogs show their Cancel and confirm buttons inline at the bottom right with a close × in the top-right corner, and the underline `Tabs` variant lays icons out beside their labels. ([#1898](https://github.com/iamharryliu/vigilant-broccoli/pull/1898))
- `ActionCard` takes a `tone` (`neutral` or `danger`) and `DangerCard` is now an `ActionCard` in the danger tone; `ClearableInput` is removed, since `SearchInput` covers inputs with a clear button; new `DialogActions` is the standard form-dialog footer (Cancel with an × icon and the submit button, right-aligned), used by `ImageCropDialog`. ([#1884](https://github.com/iamharryliu/vigilant-broccoli/pull/1884))
- New `SearchTrigger` field that opens a search dialog, `BroccoliIcon`, and a `SegmentedControl` `expandSelectedLabel` option that keeps only the selected option's label visible on phones. ([#1847](https://github.com/iamharryliu/vigilant-broccoli/pull/1847))
- New `BackToTopButton`, and `SearchDialog` results can carry a `type` badge and use a `tokens` match mode that matches each word in any order. ([#1848](https://github.com/iamharryliu/vigilant-broccoli/pull/1848))
- New `AnimatedHeight` that animates a block's height as its content changes (`SearchDialog` uses it), and `EllipsisCTA` actions can draw a divider above an item with `separatorBefore`. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- `SearchInput` is the one inline search field: pass `onClear` for an × that clears and refocuses, and `inputSize={SEARCH_INPUT_SIZE.DEFAULT}` for full height. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- `IconTabList` takes an optional `wrapperClassName` so tabs in a row with a button measure the leftover space when deciding to hide their labels. ([#1863](https://github.com/iamharryliu/vigilant-broccoli/pull/1863))
- `IconTabList` shows every tab's label while they fit and only the selected tab's once they would overflow. ([#1843](https://github.com/iamharryliu/vigilant-broccoli/pull/1843))
- `TeamAvatar` takes a `variant` prop (default bauhaus), and the neutral `ActionCard` is the counterpart of `DangerCard`: a heading and helper text with an outline action button. ([#1845](https://github.com/iamharryliu/vigilant-broccoli/pull/1845))

### react-lib-calendar

- The event details sheet closes with the standard X instead of a Close button, has no divider lines, and shows an "Open original link" button beside "Open in Google Calendar" when the description holds a link. ([#2004](https://github.com/iamharryliu/vigilant-broccoli/pull/2004))

### react-lib-checklist

- Checking off a row finishes in about 330 ms instead of 800 ms: the row collapses, then fades in at its new place, and card rows no longer leave an 8 px gap that popped away. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- A row's Delete action in the ellipsis menu has a trash icon. ([#1845](https://github.com/iamharryliu/vigilant-broccoli/pull/1845))
- Checking or unchecking a row no longer makes the rows around it flicker when the save finishes mid-animation. ([#1844](https://github.com/iamharryliu/vigilant-broccoli/pull/1844))

### react-lib-crud-list

- `CRUDItemList` takes `grouped`, which renders every row inside one `Card` separated by dividers with no gap between rows, for dense management lists. ([#2063](https://github.com/iamharryliu/vigilant-broccoli/pull/2063))
- `CRUDItemTable` renders the same create, update and delete flow as a table: rows are described with `columns`, and the row menu sits in a fixed last column. ([#2036](https://github.com/iamharryliu/vigilant-broccoli/pull/2036))
- `deleteConfirmation` takes a `label` that renames the Delete menu entry and its confirm button. ([#1898](https://github.com/iamharryliu/vigilant-broccoli/pull/1898))
- The `search` field shows a search icon beside its ×. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- `CRUDItemList` can draw an outline around each row (`outlined`) and style its create button (`createButtonVariant`, `createButtonSize`, `createButtonClassName`), and `CRUDItemFormDialog` takes `triggerVariant`, `triggerSize` and `triggerClassName`. ([#1863](https://github.com/iamharryliu/vigilant-broccoli/pull/1863))

### employee-handler-ui

- The Signatures page uses the shared email signature manager, so creating, editing and deleting a signature updates the list immediately and rolls back on failure. ([#1989](https://github.com/iamharryliu/vigilant-broccoli/pull/1989))

### react-lib-diagram

- New lib: `DiagramEditor` edits notes and directed connections as a controlled component and draws them as a leveled chart with curved arrows, hover and selection highlights, corner zoom in / out / reset controls (react-lib's new `ZoomControls`, now also behind the docs-explorer graph's buttons), a horizontal / vertical toggle and a Levels list. Each note's level is its longest path from the roots; connections closing a cycle are drawn dashed, ignored for levels and counted in a notice, and self or duplicate connections are refused. The graph model, leveling and layout are also exported React-free from `@vigilant-broccoli/react-lib-diagram/model`. ([#2010](https://github.com/iamharryliu/vigilant-broccoli/pull/2010))

### react-lib-email-signature

- New lib with the email signature `SignatureManager` (preset or custom HTML form, live preview, selected badge, optimistic create, edit and delete with rollback), `SignaturePreview`, `{{name}}`/`{{email}}` rendering and DOMPurify sanitizing, plus a React-free `/render` entry for server routes. ([#1989](https://github.com/iamharryliu/vigilant-broccoli/pull/1989))

### react-lib-higher-level

- `NewspaperList` renders each column's items as rows in one grouped `Card` with dividers instead of one card per item. ([#2063](https://github.com/iamharryliu/vigilant-broccoli/pull/2063))
- `NewspaperList` shows react-lib's `fill` `Spinner` instead of "Loading…" text while `loading`, so mobile-manager-next's Newspaper tab no longer renders its own. ([#1941](https://github.com/iamharryliu/vigilant-broccoli/pull/1941))

### react-lib-language-learning

- New lib holding the Language view (learn, review, seen and settings tabs, mastered words, first-load spinner) and the word and sentence route handlers (`@vigilant-broccoli/react-lib-language-learning/server`) that mobile-manager-next and local-manager-next share; it replaces mobile-manager-next's own copies. ([#1932](https://github.com/iamharryliu/vigilant-broccoli/pull/1932))
- Mastered words are per language: each language row has its own check button, Review shows a word until it is mastered in every shown language, and the Seen list flags the languages mastered so far. Example sentences use the English meaning being learned, Review sentences work in words you have seen but not mastered, the next button turns into a spinner while loading, and tapping a sentence word offers Mastered beside Learn. Mastered words turn green in a sentence as soon as you mark them, matched by spelling on your device, so no mastered words go to the model. ([#1936](https://github.com/iamharryliu/vigilant-broccoli/pull/1936))
- Settings has a Your language choice (English by default): the word in your language heads Learn and Review above the other languages, and it is left out of the studied rows, mastery and Review. Example sentence translations are written in that language too. ([#2034](https://github.com/iamharryliu/vigilant-broccoli/pull/2034))
- The dialog that opens when you tap a word in an example sentence shows a short English definition of the word, and Mastered reuses the lookup that produced it. ([#1938](https://github.com/iamharryliu/vigilant-broccoli/pull/1938))
- Review has a Focus select (All or a shown language): with a language focused, a word mastered in it leaves Review whatever the other languages say. All, the default, keeps needing every shown language mastered. ([#1952](https://github.com/iamharryliu/vigilant-broccoli/pull/1952))

### react-lib-media

- The image gallery's Stack layout flips images with a tap on its left or right half or a horizontal swipe, has arrow-shaped previous and next buttons, and an open button that replaces click-to-open. ([#1863](https://github.com/iamharryliu/vigilant-broccoli/pull/1863))
- The image gallery's Masonry layout can show an optional caption under each image, used for album names and dates on the photography gallery's album list. ([#2030](https://github.com/iamharryliu/vigilant-broccoli/pull/2030))

### react-lib-tasks

- `GoogleTasksComponent` takes `leadingHeaderActions`, rendered left of the search icon in the list header. ([#1906](https://github.com/iamharryliu/vigilant-broccoli/pull/1906))
- The recurring-schedule picker's preview calendar now opens inside its action card, and the Tasks search button has an outline. ([#1903](https://github.com/iamharryliu/vigilant-broccoli/pull/1903))
- The recurring-schedule picker's preview summary is an action card with Reset and Preview buttons, and its preview calendar is centered; `task-search`'s `focusTaskRow` is importable from `@vigilant-broccoli/react-lib-tasks/task-search`. ([#1902](https://github.com/iamharryliu/vigilant-broccoli/pull/1902))
- New shared `TaskListsManager` (search, sort, a dashed Create New Task List button, rename, set default, delete, and an optional per-board checkbox) used by both the board's Board Task Lists dialog and Tasks' header dialog; it replaces the board's Add Lane dialog. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- `KanbanBoards` moves rename, delete and the task lists dialog into each board's sidebar menu, closes its sidebar with a hide icon like the docs explorer, uses a `SearchTrigger` that `/` opens, and `GoogleTasksComponent` can save its sort order remotely through `sortModeStore`. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- The `TaskListsManager` search has an × that clears it. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))
- `GoogleTasksComponent` hides the row drag handle in the Eisenhower, commit type and date created sorts, where dragging cannot reorder; default order and kanban keep it. ([#1915](https://github.com/iamharryliu/vigilant-broccoli/pull/1915))
- A checked task no longer pops back into the active list when a focus refresh that started before the check returns; it stays in Completed (most visible in Tasks' database storage). ([#1925](https://github.com/iamharryliu/vigilant-broccoli/pull/1925))

### react-pomodoro

- The Pomodoro timer (`PomodoroEngine`, `PomodoroUtilityContent`) moved out of `react-utility` into its own `@vigilant-broccoli/react-pomodoro` lib, so a Pomodoro change no longer rebuilds and redeploys every `react-utility` consumer. ([#1914](https://github.com/iamharryliu/vigilant-broccoli/pull/1914))
- The Pomodoro timer can play focus music (`PomodoroEngine` takes `musicTracks`), auto-start breaks and/or focus sessions, mute every sound with a speaker button, show the countdown in the browser tab title, and flip the circle between time left and time passed with the full length beneath it; its settings dialog groups Timer and Music options. ([#1913](https://github.com/iamharryliu/vigilant-broccoli/pull/1913))

### react-sandbox

- The Security News List entry is now Newspaper List (`/newspaper-list`), showing a subscribed item beside everything else. ([#1930](https://github.com/iamharryliu/vigilant-broccoli/pull/1930))
- The component library has a new Action Card entry, and its overview page groups the `react-lib` components into subsections (Action Card, Alerts, Avatar, Buttons, Dashboard, Data Visualization, Images, Links, Loading, Menu, Search, Text Input, User Selection). ([#1884](https://github.com/iamharryliu/vigilant-broccoli/pull/1884))
- The component library has new Search Trigger and Broccoli Icon entries, and Segmented Control gains a selected-label-only example. ([#1847](https://github.com/iamharryliu/vigilant-broccoli/pull/1847))
- The component library has a new Back To Top Button entry. ([#1848](https://github.com/iamharryliu/vigilant-broccoli/pull/1848))
- The Search Input entry shows compact and full-height fields with a clearing ×, and the Highlight Match and Kanban Board searches use it. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))

### sidebar

- `Sidebar` accepts `onSearch` to show its Search row for an app's own search instead of the built-in page dialog. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- Search results show their parents as a breadcrumb with `>` (for example `Where Is > Rooms`), and the separator is exported as `SEARCH_PATH_SEPARATOR`. ([#1863](https://github.com/iamharryliu/vigilant-broccoli/pull/1863))

### tasks-next

- Task lists are managed from a header dialog next to the storage select. Settings is one page of action cards instead of tabs: Export (opens a list picker dialog) and Import, then a Delete all data danger card (after typing the storage name) that removes that storage's lists, tasks and boards, then a Session section with Sign out. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- The embedded task list can show a Google, Database or Local storage select left of its search icon (`?storageSelect=1`, or `?storage=local` for the frame's own browser storage), and switching storage opens that store's own list. The task lists and settings buttons in the header are outlined. ([#1906](https://github.com/iamharryliu/vigilant-broccoli/pull/1906))
- The embedded task list keeps its sort order on the server, so it survives an iframe's cleared storage. ([#1849](https://github.com/iamharryliu/vigilant-broccoli/pull/1849))
- A task's due date shows on the day it is set instead of the day before in timezones west of UTC, in the list and on the Kanban board. ([#1855](https://github.com/iamharryliu/vigilant-broccoli/pull/1855))
- Checking a repeating task twice quickly logs one completed entry instead of two. ([#1855](https://github.com/iamharryliu/vigilant-broccoli/pull/1855))
- A repeating task is computed from its schedule instead of stored as a new copy with a due date: its next occurrence stays hidden until it is due, a missed one is labelled with its date, and the Kanban board shows repeating tasks the same way as the list. ([#1842](https://github.com/iamharryliu/vigilant-broccoli/pull/1842))
- A task's ellipsis menu has Edit instead of Repeat; it opens an Edit task dialog with the name and, in Local and Database storage, the repeat schedule. ([#1845](https://github.com/iamharryliu/vigilant-broccoli/pull/1845))
- Each pull request gets a browser-only preview of Tasks on Cloudflare Pages, using Local storage with no sign-in, so it shows on the Deployments page. ([#1846](https://github.com/iamharryliu/vigilant-broccoli/pull/1846))

### utilities-ui

- The utilities search shows a search icon and an × that clears it. ([#1862](https://github.com/iamharryliu/vigilant-broccoli/pull/1862))

### vb-express

- Seeds one API key per client app at boot (`chat`, `docs-md`, `hearth`, `mobile-manager`), each limited to the services that app calls, so a leaked app key no longer reaches every service or the API key admin routes; `legacy-shared` stays the admin key for local-manager-next. The `rotate-secrets` workflow fills the new keys in Vault; until it runs, the apps keep the admin key. ([#2037](https://github.com/iamharryliu/vigilant-broccoli/pull/2037))
- Sign-in data moves from the shared Supabase project to Neon Postgres (set by `DATABASE_URL`), and the nightly Neon backup and weekly restore check cover it. ([#1636](https://github.com/iamharryliu/vigilant-broccoli/pull/1636))
- The public photography albums list now includes each album's last upload time (`updatedAt`) so the gallery can show a date under each album. ([#2030](https://github.com/iamharryliu/vigilant-broccoli/pull/2030))

### observability

- The Grafana VM now runs Prometheus (15-day retention) and a Cloud overview dashboard showing up/down, latency and certificate expiry for every URL in `.upptimerc.yml` plus the VM's CPU, memory and disk; run `pnpm grafana:probes:push` after changing the monitored sites. ([#1979](https://github.com/iamharryliu/vigilant-broccoli/pull/1979))
- The Grafana VM no longer accepts SSH from the internet: `pnpm grafana:ssh` and the other `grafana:*` scripts connect through its Cloudflare tunnel at `ssh-grafana.vigilant-broccoli.app` behind an owner-only Access login, using the `cloudflared` that `mise install` now provides. ([#1986](https://github.com/iamharryliu/vigilant-broccoli/pull/1986))
- Logs from all four local PM2 apps (`cloud-services-next`, `local-services-next`, `local-manager-next` and `music-next`) reach the local Grafana's Loki, labelled by app. ([#1956](https://github.com/iamharryliu/vigilant-broccoli/pull/1956))
- Grafana has a Fly Prometheus data source for machine and proxy metrics, and the health check flags a stopped Fly log shipper within 30 minutes through a heartbeat the shipper sends itself, instead of after six hours. ([#1953](https://github.com/iamharryliu/vigilant-broccoli/pull/1953), [#1954](https://github.com/iamharryliu/vigilant-broccoli/pull/1954))
- Grafana alert rules now flag a failing public URL, a certificate within 14 days of expiry and a disk on track to fill within 3 days; firing rules turn the VM's `/health` 503 so Upptime raises them, with no contact point or new secret. Run `pnpm grafana:alerts:push` after editing `infrastructure/terraform/grafana-alerting/`. ([#2033](https://github.com/iamharryliu/vigilant-broccoli/pull/2033))
- The Grafana VM now ships Fly app logs itself, reaching Fly's private network through an outbound WireGuard peer, so the always-awake `vb-log-shipper` Fly machine (~$2/mo) can be scaled to 0 and kept only for rollback. `pnpm grafana:log-shipper:push` writes the peer config and token to the VM, and the health check now logs in to Fly's NATS through the tunnel every 5 minutes and reads the shipper's Vector metrics, flagging NATS or Loki errors and a day with no Fly logs received. ([#2055](https://github.com/iamharryliu/vigilant-broccoli/pull/2055))

### web-terminal

- The Dev menu has a `/ship-pr` button that runs on tap, so a session's changes can be published from a phone without typing the command. ([#1988](https://github.com/iamharryliu/vigilant-broccoli/pull/1988))

### immich

- The Immich VM no longer accepts SSH from the internet: `pnpm immich:ssh` and the other `immich:*` scripts connect through its Cloudflare tunnel at `ssh-immich.vigilant-broccoli.app` behind an owner-only Access login, and its cloudflared image is pinned to `2026.11.1` instead of `latest`. ([#1996](https://github.com/iamharryliu/vigilant-broccoli/pull/1996))
- Immich stays on v3.1.0 when its VM is rebuilt, instead of pulling whatever `release` points to; a rebuild had pulled 4.0.0, which crash-looped against the existing database and took the site down. ([#1997](https://github.com/iamharryliu/vigilant-broccoli/pull/1997))

### rabbitmq

- The RabbitMQ and socket-server VM no longer accepts SSH from the internet: `pnpm oci:vm:ssh`, `sshocivm`, `tf:post-apply` and the rotation scripts connect through its Cloudflare tunnel at `ssh-queue.vigilant-broccoli.app` behind Access, and its RabbitMQ, Caddy and cloudflared images are pinned instead of floating. ([#1999](https://github.com/iamharryliu/vigilant-broccoli/pull/1999))
- A RabbitMQ password rotation now reaches the production email services as well as staging, and `tf:post-apply` rotates the password itself when a rebuilt broker no longer accepts the one in Vault, failing with the recovery command when it cannot check, so a rebuild no longer leaves the email services refused by the broker. ([#2006](https://github.com/iamharryliu/vigilant-broccoli/pull/2006))

### ci-rotate-secrets

- The socket-server token sync and RabbitMQ password rotation reach the VM through its Cloudflare tunnel with an Access service token, since its port 22 is closed. ([#1999](https://github.com/iamharryliu/vigilant-broccoli/pull/1999))

### code-server

- The code-server VM no longer accepts SSH from the internet: `pnpm code-server:ssh`, the other `code-server:*` scripts and `agentic-pr-create --vm` connect through a new Cloudflare tunnel at `ssh-code-server.vigilant-broccoli.app` behind an owner-only Access login, the 10-minute GitHub token refresh reaches it with its own Access service token, and its Caddy image is pinned to `2.11.9-alpine`. ([#1998](https://github.com/iamharryliu/vigilant-broccoli/pull/1998))
- The code-server container no longer has a sudo password, so a leaked web login password cannot escalate to root in the container; this applies once the VM is rebuilt with `manual-replace-code-server`. ([#2032](https://github.com/iamharryliu/vigilant-broccoli/pull/2032))

### gitea

- The Gitea VM no longer accepts host SSH from the internet: `pnpm gitea:ssh`, the backup, restore and token rotation scripts, and the nightly `cron-backup` dump connect through a new Cloudflare tunnel at `ssh-gitea.vigilant-broccoli.app` behind Access, CI with its own service token. Gitea and Caddy are pinned to the versions running today so the VM replacement cannot jump a major version. ([#2001](https://github.com/iamharryliu/vigilant-broccoli/pull/2001))

### grind-75-react

- Rust solutions for the first 10 problems now show next to the other languages, with syntax highlighting ([#2015](https://github.com/iamharryliu/vigilant-broccoli/pull/2015)).

### seafile

- The Seafile VM no longer accepts SSH from the internet: `pnpm seafile:ssh`, the other `seafile:*` scripts, `journal:sync` and `journal:deploy` connect through a new Cloudflare tunnel at `ssh-seafile.vigilant-broccoli.app` behind an owner-only Access login, while drive and journal keep their existing web path; Caddy is pinned to `2.11.9-alpine` and the new cloudflared to `2026.11.1`. ([#2000](https://github.com/iamharryliu/vigilant-broccoli/pull/2000))

</details>

<details>
<summary>November 2026</summary>

### mobile-manager-next

- Language autoplay now lets each word finish, pauses briefly, then speaks its example sentence and pauses again before the next language, instead of sometimes cutting the word off or skipping the sentence; a speaker tap, selection or sentence button stops the rest ([#1833](https://github.com/iamharryliu/vigilant-broccoli/pull/1833)).
- The Tasks tab now frames tasks-next in Database storage instead of Google Tasks, so its list is separate from your Google tasks ([#1831](https://github.com/iamharryliu/vigilant-broccoli/pull/1831)).
- The Language tab has Learn new words, Seen and Settings tabs: a word-type select with a shuffle-style next button, per-language autoplay that speaks the word then its example sentence, synonyms as tappable badges, tappable sentence words (with a confirmation) to learn them, Seen words as badges or rows you can tap to learn again, and Settings for the languages shown and the speech speed (0.5x to 2.00x). Only the languages you choose are translated, and repeated speech is cached (with the sentence's audio fetched while the word plays), so replaying a word costs no extra request ([#1824](https://github.com/iamharryliu/vigilant-broccoli/pull/1824)).
- The sidebar has a search that jumps to any home tab ([#1824](https://github.com/iamharryliu/vigilant-broccoli/pull/1824)).

### react-lib-speech

- `useTextToSpeech`'s `speak` resolves when the clip finishes (or fails, or is replaced or stopped) rather than when it starts, so callers can chain clips and keep a speaker highlighted while it plays ([#1833](https://github.com/iamharryliu/vigilant-broccoli/pull/1833)).

### cloud-8-skate-react

- The phone menu drawer closes when you tap outside it ([#1826](https://github.com/iamharryliu/vigilant-broccoli/pull/1826)).
- Inner pages and the home page's About and Calendar sections match the hero card's 800px maximum width, and the stray light line under the desktop top bar is gone ([#1812](https://github.com/iamharryliu/vigilant-broccoli/pull/1812)).

### local-manager-next

- The home page task card and the Kanban page frame tasks-next in Database storage instead of Google Tasks, so their lists are separate from your Google tasks ([#1839](https://github.com/iamharryliu/vigilant-broccoli/pull/1839)).
- The Feature Sandbox text-to-speech panel has a provider selector (ElevenLabs or Cartesia) to compare the two voices ([#1823](https://github.com/iamharryliu/vigilant-broccoli/pull/1823)).

### public-links

- The browser quick links include Cartesia's subscription and API keys pages ([#1823](https://github.com/iamharryliu/vigilant-broccoli/pull/1823)).

### vb-express

- Text-to-speech falls back to Cartesia when ElevenLabs runs out of quota, and the request can choose either provider ([#1823](https://github.com/iamharryliu/vigilant-broccoli/pull/1823)).
- A daily `cron-check-elevenlabs-quota` workflow emails when the ElevenLabs character quota reaches 80% and again when it runs out, once per level per quota cycle ([#1802](https://github.com/iamharryliu/vigilant-broccoli/pull/1802)).

### notepad-react

- Each note in the sidebar has an ellipsis menu with Delete (and its confirmation), replacing the Delete note button above the editor ([#1805](https://github.com/iamharryliu/vigilant-broccoli/pull/1805)).
- The note editor has an eye button, and Cmd/Ctrl+Shift+V, that toggles a rendered markdown preview of the selected note ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- New Notepad app at notepad.vigilant-broccoli.app: multiple notes saved in the browser, with no sign-in or server ([#1785](https://github.com/iamharryliu/vigilant-broccoli/pull/1785)).

### react-lib-calendar

- The Create calendar event dialog's link reads "Calendar - Add event" instead of "Bookmarklet", so the bookmark dragged from it has a clear name ([#1807](https://github.com/iamharryliu/vigilant-broccoli/pull/1807)).

### react-lib

- New `IconTabList` shows icon-only tabs and reveals the label of the selected one, now shared by Hearth and mobile-manager; `useTextToSpeech` (now in `react-lib-speech`) can keep generated audio in memory with `cacheAudio` and prefetch a clip with `prefetch`, so repeating the same text makes no new request ([#1824](https://github.com/iamharryliu/vigilant-broccoli/pull/1824)).
- `Tabs` takes a `variant` prop: the default sliding pill or a new underline style. `SearchDialog` also matches a result's description, so a query can name its context, such as "home settings data" ([#1822](https://github.com/iamharryliu/vigilant-broccoli/pull/1822)).
- New `DocumentAssistantDialog`, the AI chat dialog with a line diff and Apply that Hearth's whiteboard used, now shared so other editors can use it ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- `SyncedTextEditor` fills its container's height again inside the markdown preview pane, so the Notepad in local-manager, mobile-manager and the Notepad app is no longer stuck at a short textarea ([#1805](https://github.com/iamharryliu/vigilant-broccoli/pull/1805)).
- `SignOutButton` now reads "Sign out", and a new `SignOutLabel` gives menus and sidebars the same logout icon and label, so every app's sign-out control looks alike ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- `DangerCard` takes Hearth's delete-home design (a red border with a filled red action button) and can hold its confirmation dialog as children; Hearth's Delete home card now uses it ([#1798](https://github.com/iamharryliu/vigilant-broccoli/pull/1798)).
- New `CollapsibleCard` (one collapsible section drawn as a single bordered card, with a tinted header bar and an unstyled body) and `DangerCard` (a red-outlined card with a heading, warning text and a red outline action button) components, shown in the component library ([#1796](https://github.com/iamharryliu/vigilant-broccoli/pull/1796)).
- New `CheckboxCardGroup` (a row of bordered checkbox cards for choosing any number of options) and `Hyperlink` (a text link with an optional leading icon that opens absolute URLs in a new tab with an external arrow) components ([#1792](https://github.com/iamharryliu/vigilant-broccoli/pull/1792)).
- New `KanbanBoard` swimlane component in `react-lib-checklist` with drag-and-drop cards and lane reordering, header slots and CheckList-style rows, shown in the component library ([#1780](https://github.com/iamharryliu/vigilant-broccoli/pull/1780)).

### react-lib-higher-level

- `MarkdownPreviewPane` moves its mode switch and extra buttons from an overlay into a thin, tinted, right-aligned header bar that shares one border with the editor or preview below it, like `CollapsibleCard`; the switch is an Edit/Preview segmented control, and the rendered preview starts at the same inset as the editor text, so nothing shifts when toggling, in every notepad and whiteboard that uses it ([#1805](https://github.com/iamharryliu/vigilant-broccoli/pull/1805)).
- New `MarkdownPreviewPane` gives any notepad-style editor an opt-in markdown preview toggle (an eye/pencil button and Cmd/Ctrl+Shift+V), with a slot for extra buttons ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).

### hearth

- The home page and Kitchen Planner tab bars (including the Grocery, Kitchen chores and Kitchen projects list tabs) show an icon per tab and the label only on the selected tab ([#1841](https://github.com/iamharryliu/vigilant-broccoli/pull/1841)).
- On phones the Kitchen Planner and Activity Planner are tabbed pages with an icon per tab that shows its label when selected: Kitchen Planner has Lists (a selector for the grocery list and kitchen chores), In Season, Whiteboard, Projects, Calendar and Assistant tabs, and Activity Planner has Activities, Whiteboard and Events. Each fills the screen and scrolls inside its list, the old Grocery, In Season, Chores, Notes, Projects, Events and Food Assistant sub-pages are gone, and every tab set in the app now has icons ([#1825](https://github.com/iamharryliu/vigilant-broccoli/pull/1825)).
- User Settings has a Language picker (English, Español, Français, Svenska, 简体中文); the top bar, sidebar and its search, settings, tab labels, grocery, chores, task and activity lists, and the Where Is, Receipts and Master List headers follow it ([#1825](https://github.com/iamharryliu/vigilant-broccoli/pull/1825)).
- Home Settings' loading placeholder shows its tab strip and only the section being loaded, and the grocery list's placeholder rows include their store-section badges ([#1825](https://github.com/iamharryliu/vigilant-broccoli/pull/1825)).
- Settings is now Home Settings at `/home-settings` (the old URL redirects), with General (name, description, delete home), Members (list and invites) and Data (export and import) tabs. The receipt rename options moved to a Settings tab on Receipts, and the sidebar search jumps straight to the Home tabs (Whiteboard, Tasks and, on phones, Calendar) and to each Home Settings tab, matching queries such as "home settings data" ([#1822](https://github.com/iamharryliu/vigilant-broccoli/pull/1822)).
- The whiteboard's AI edit dialog now uses the shared `DocumentAssistantDialog`; its chat bubbles take the app's neutral colours ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- Manage tasks has two tabs, Recurring tasks and Import/Export; Export and Import (file or pasted JSON) now sit inline in the second tab instead of a nested dialog ([#1809](https://github.com/iamharryliu/vigilant-broccoli/pull/1809)).
- The whiteboard editor toggles between editing and markdown preview with Cmd/Ctrl+Shift+V on the home, activity notes, kitchen notes and whiteboard pages, through the shared preview pane now used by every notepad; the toggle button's tooltip shows the shortcut ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- The user menu's Sign out has a logout icon and the menu's normal color instead of red ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- The whiteboard and notepad text editors support Cmd/Ctrl+Shift+K to delete the selected lines (or the caret's line), keeping the caret in the same column on the line that takes its place ([#1778](https://github.com/iamharryliu/vigilant-broccoli/pull/1778)).
- The recurring-task schedule is one Repeat select: Does not repeat (the default, a single date that stays pending until completed), Daily, Weekdays, Weekends, Every week, Weekday of month, Date of month and Annually (a month and day each year, with Feb 29 landing on Feb 28 in common years). Each mode starts from today's weekday, week of the month or date, and the calendar preview opens from a Preview button ([#1771](https://github.com/iamharryliu/vigilant-broccoli/pull/1771)).
- Recurring tasks can repeat on chosen days of the month (such as the 1st and 15th, with the 29th-31st landing on a short month's last day) as well as every week or on chosen weekdays of the month. The schedule picker is regrouped as Every week, Weekday of month and Date of month with weekday presets, round chips, and a calendar and next-occurrence summary that show the schedule before saving ([#1767](https://github.com/iamharryliu/vigilant-broccoli/pull/1767)).
- Sidebar search opens a dialog from the Search row or the `/` key and fuzzy-matches every page, with nested pages showing their parent group ([#1744](https://github.com/iamharryliu/vigilant-broccoli/pull/1744)).
- Grocery items show a store-section badge (produce, dairy, meat and so on, matched from the item's name) and a Sort select beside the list title, on the Grocery page and in Kitchen Planner, can order the list by section, which turns drag-reordering off ([#1740](https://github.com/iamharryliu/vigilant-broccoli/pull/1740)).
- Where Is shows a storage area's photos as a shuffled stack you page through, moves the added date to the bottom of the details, drops the description from list rows and adds View details, with icons, to each row's menu ([#1733](https://github.com/iamharryliu/vigilant-broccoli/pull/1733)).
- Where Is gains rooms: storage areas can be assigned to a room, each shows its room in a badge and search matches room names, a Rooms tab adds, renames and deletes rooms (deleting leaves areas unassigned) and the form can add a room inline, the detail view shows the room, and export and import carry rooms ([#1727](https://github.com/iamharryliu/vigilant-broccoli/pull/1727)).
- Where Is loads faster: the list signs all photo links in one request, shows one small thumbnail per item instead of a stack of full-size photos, and shows the search box and placeholder rows while it loads; imported photos get thumbnails too ([#1724](https://github.com/iamharryliu/vigilant-broccoli/pull/1724)).
- On phones the home page is one tabbed view with Tasks first and selected by default, plus Whiteboard and Calendar, replacing the separate Whiteboard, Tasks and Calendar entries under Home in the menu; only the task list scrolls, recurring tasks are highlighted yellow, and the progress bar counts only today's recurring tasks ([#1716](https://github.com/iamharryliu/vigilant-broccoli/pull/1716)).
- New Whiteboard and Tasks tabs on the home page with recurring and one-off tasks stored per home, assignable to members, with each recurring occurrence its own instance and carried-over ones labeled missed ([#1485](https://github.com/iamharryliu/vigilant-broccoli/pull/1485), [#1493](https://github.com/iamharryliu/vigilant-broccoli/pull/1493), [#1495](https://github.com/iamharryliu/vigilant-broccoli/pull/1495), [#1508](https://github.com/iamharryliu/vigilant-broccoli/pull/1508), [#1561](https://github.com/iamharryliu/vigilant-broccoli/pull/1561)).
- New checklist, leisure and task items go to the top of their lists and can be dragged to reorder, and lists refresh when the tab regains focus ([#1387](https://github.com/iamharryliu/vigilant-broccoli/pull/1387), [#1486](https://github.com/iamharryliu/vigilant-broccoli/pull/1486), [#1587](https://github.com/iamharryliu/vigilant-broccoli/pull/1587), [#1588](https://github.com/iamharryliu/vigilant-broccoli/pull/1588)).
- The recurring-task reset is replaced by Export and Import. Import matches tasks by title and never deletes anything. Deleting a recurring task now archives it, so its completed history stays ([#1591](https://github.com/iamharryliu/vigilant-broccoli/pull/1591)).
- Tasks and checklist items animate as they are added, completed and reopened, with skeletons instead of misleading empty states while loading ([#1513](https://github.com/iamharryliu/vigilant-broccoli/pull/1513), [#1509](https://github.com/iamharryliu/vigilant-broccoli/pull/1509), [#1515](https://github.com/iamharryliu/vigilant-broccoli/pull/1515)).
- Owners and admins can share invite links through any chat app, and all user data can be exported from Settings ([#1548](https://github.com/iamharryliu/vigilant-broccoli/pull/1548), [#1490](https://github.com/iamharryliu/vigilant-broccoli/pull/1490)).
- Where Is separates Analyze from Save, makes photos optional and sorts tags alphabetically ([#1531](https://github.com/iamharryliu/vigilant-broccoli/pull/1531), [#1532](https://github.com/iamharryliu/vigilant-broccoli/pull/1532), [#1533](https://github.com/iamharryliu/vigilant-broccoli/pull/1533)).
- Checklist rows share a standard ellipsis menu, and deleting a one-off task asks for confirmation ([#1607](https://github.com/iamharryliu/vigilant-broccoli/pull/1607)).
- Content-heavy dialogs go full screen on phones, and recipes respond to browser back and forward ([#1498](https://github.com/iamharryliu/vigilant-broccoli/pull/1498), [#1594](https://github.com/iamharryliu/vigilant-broccoli/pull/1594)).
- Deleting a home asks for confirmation in a dialog instead of a browser prompt ([#1672](https://github.com/iamharryliu/vigilant-broccoli/pull/1672)).
- Where Is autosaves updates, reorders and confirms photo removal, and reviews suggested tags before adding them ([#1625](https://github.com/iamharryliu/vigilant-broccoli/pull/1625)).
- The whiteboard AI edit button is hidden on phones ([#1641](https://github.com/iamharryliu/vigilant-broccoli/pull/1641)).

### react-lib-checklist

- Checklist rows now slide to their new position when the list is re-sorted, instead of jumping ([#1834](https://github.com/iamharryliu/vigilant-broccoli/pull/1834)).

### tasks-next

- A repeating task's next occurrence stays hidden until its due date, and a missed one stays as the only copy, labelled with the date it was missed ([#1837](https://github.com/iamharryliu/vigilant-broccoli/pull/1837)).
- Tasks in Local and Database storage can repeat: a task's menu has Repeat, and completing it adds its next occurrence ([#1831](https://github.com/iamharryliu/vigilant-broccoli/pull/1831)).
- `/embed` and `/embed/board` take `?storage=database` so an embedder can show Database tasks instead of Google Tasks, and the add-task box no longer lags while typing ([#1831](https://github.com/iamharryliu/vigilant-broccoli/pull/1831)).
- Settings' Sign out button has a logout icon and shows a spinner while signing out ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- Tasks moved to tasks.vigilant-broccoli.app (staging at staging-tasks.vigilant-broccoli.app), and the manager apps embed it from there; the old harryliu.dev hostnames no longer resolve and do not redirect ([#1794](https://github.com/iamharryliu/vigilant-broccoli/pull/1794)).
- A search icon in the list header and the board header opens a dialog that finds a task in any list (any list with a lane, on the board) and jumps to it, switching list or board and highlighting the task. A kanban lane's title, drag grip, sort and remove button share one header row pair, so a list's name shows once ([#1782](https://github.com/iamharryliu/vigilant-broccoli/pull/1782)).
- Kanban boards can be framed by other apps at `/embed/board`, which borrows the embedding page's session, and the board sidebar's left padding is tighter ([#1779](https://github.com/iamharryliu/vigilant-broccoli/pull/1779)).
- New Google Tasks app at tasks.harryliu.dev, which the manager apps also embed. Sign-in from an embed opens a popup and hands the session back to the frame ([#1600](https://github.com/iamharryliu/vigilant-broccoli/pull/1600), [#1601](https://github.com/iamharryliu/vigilant-broccoli/pull/1601)).
- Only the manager apps can embed it, and their frames are sandboxed ([#1603](https://github.com/iamharryliu/vigilant-broccoli/pull/1603)).
- Embedded views fill their frame without padding or a card border ([#1610](https://github.com/iamharryliu/vigilant-broccoli/pull/1610)).
- Lists load every task: active ones first, then completed history in 30-day batches as you scroll ([#1609](https://github.com/iamharryliu/vigilant-broccoli/pull/1609)).
- The header shows the default list's real title instead of a loading skeleton ([#1608](https://github.com/iamharryliu/vigilant-broccoli/pull/1608)).
- Tasks can be deleted from a row's ellipsis menu ([#1607](https://github.com/iamharryliu/vigilant-broccoli/pull/1607)).
- Self-hosting is supported through a published Docker image, with Supabase and framing settings read at runtime ([#1605](https://github.com/iamharryliu/vigilant-broccoli/pull/1605)).
- New settings page with task-list management, export and sign-out, plus a local mode that works without signing in. Embedders can share their session, so the manager's Tasks tab needs no separate sign-in ([#1634](https://github.com/iamharryliu/vigilant-broccoli/pull/1634), [#1635](https://github.com/iamharryliu/vigilant-broccoli/pull/1635)).
- A storage select in the header (Google, Database, Local, also on Settings) chooses where tasks live; Database keeps them in Supabase and Local in the browser, and each store has its own lists and default list ([#1777](https://github.com/iamharryliu/vigilant-broccoli/pull/1777)).
- Settings is split into Tasks, Import / Export and Account tabs: lists show their active-task counts and an ellipsis menu to rename, set as default or delete, with a Delete all option, and export and import carry tasks, notes, due dates, completion and kanban boards, with a running import count and fast bulk import for Database and Local ([#1777](https://github.com/iamharryliu/vigilant-broccoli/pull/1777)).
- A List / Kanban toggle shows every list as a lane on the same kanban board as the local manager, with boards, lane reordering, per-list sort and drag between lanes; boards save to Supabase (Google and Database) or the browser (Local) ([#1777](https://github.com/iamharryliu/vigilant-broccoli/pull/1777)).

### job-hunt-next

- When a LinkedIn scan finishes, a dismissible banner on Job postings shows how many of the opened postings were captured and how many failed, and the Active, Applied and Archived tabs read "n of total" while the filters hide some of their postings ([#1838](https://github.com/iamharryliu/vigilant-broccoli/pull/1838)).
- The job postings Filters dialog can hide postings by employment type (part-time, independent contractor, contractor, freelance, fixed term, permanent, full-time) and show only those posted in the past day, week, 2 weeks or month ([#1832](https://github.com/iamharryliu/vigilant-broccoli/pull/1832)).
- The phone menu drawer closes when you tap outside it ([#1826](https://github.com/iamharryliu/vigilant-broccoli/pull/1826)).
- The application and search-results bookmarklet links are named "Job Hunt - Save job posting" and "Job Hunt - Scan job postings" (Swedish "Job Hunt - Spara jobbannons" and "Job Hunt - Skanna jobbannonser"), so the bookmarks dragged to the bar say what they do and which app they belong to ([#1807](https://github.com/iamharryliu/vigilant-broccoli/pull/1807)).
- Matches is renamed Job postings, now at `/job-postings` (old `/matches` links and installed bookmarklets redirect there), and each posting's ellipsis menu gets Create application, which starts the tailored resume and cover letter run and marks the posting applied once it starts; it is hidden when the posting already has an application ([#1808](https://github.com/iamharryliu/vigilant-broccoli/pull/1808)).
- Notes and the Career experience editor toggle their markdown preview with Cmd/Ctrl+Shift+V as well as the corner eye/pencil button, which replaces the career editor's Edit/Preview switch; the career preview now renders like Notes ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- Matches and Applications use tabs that end in Settings, where Clear all sits in a red danger card (it soft-deletes with an Undo toast: Matches postings stay restorable from Deleted and application folders go to the trash for 7 days). Matches splits into Matches, Applied, Archived and Deleted tabs (Deleted lists soft-deleted postings with a Restore action), the card shows a labelled summary with a More information section, and Redo matching and the brief's Regenerate become one Regenerate matching action ([#1796](https://github.com/iamharryliu/vigilant-broccoli/pull/1796)).
- Applications also lists postings marked as applied that have no generated application, with a "No resume or letter" badge, disabled Resume and Cover letter tabs and a Generate resume and cover letter action, and the expand caret moves to the right ([#1796](https://github.com/iamharryliu/vigilant-broccoli/pull/1796)).
- The Skills page takes over Suggest skills, the suggested skills and the most common gaps, and tracks Headless CMS, Cloudflare, Claude, OpenAI, Agentic coding, Platform engineering and Prompt engineering; the skills graph opens already laid out instead of expanding from a clump ([#1796](https://github.com/iamharryliu/vigilant-broccoli/pull/1796)).
- Archive, Mark as applied, Delete and application status changes show an Undo toast in the bottom-left, and cards animate out. Deletes are soft: postings and application folders are held for 7 days, then purged on the next list read. Matches also gain Redo matching (paste new posting text to re-score it), Move to archived for applied postings, an employment type in each brief, filters that persist across refreshes, "Postgraduate" in the graduate filter, NoSQL, Cursor, RTOS, Modbus and Profinet skills with a Hardware group, a top-level Glossary page, a Skills graph URL with an icon tab strip, and sidebar search results for the Skills graph ([#1793](https://github.com/iamharryliu/vigilant-broccoli/pull/1793)).
- Skills gets a Glossary tab that lists every skill with a short description, and NetSuite joins the tracked skills ([#1760](https://github.com/iamharryliu/vigilant-broccoli/pull/1760)).
- Skills groups split AI into LLM frameworks, Machine learning and a smaller AI group, add Game development, and track PyTorch, TensorFlow, LangChain, LangGraph, MATLAB, Gradle, Unity, Unreal Engine, Salesforce and WordPress, with AWS CDK, CloudFormation and Argo CD matching their existing skills ([#1759](https://github.com/iamharryliu/vigilant-broccoli/pull/1759)).
- Matches gets a Filters dialog (match level, hide internships or graduate roles, the spoken languages you speak), archiving and Mark as applied from each card's ellipsis menu with a separate Archived section, clickable skill badges that list the postings naming them, and a broader skill vocabulary with grouped skills. A new Skills page under Career profile shows your coverage by skill group and a skills graph, and Notes can preview its markdown ([#1754](https://github.com/iamharryliu/vigilant-broccoli/pull/1754)).
- A sidebar search (the Search row or `/`) finds any page, Applications can be cleared with one confirmed action and shows long dates such as November 21, 2026, Matches writes a brief for each new posting (summary, level, location, work mode, Swedish requirement, must-haves and an alphabetical abbreviations table), and a new Workflow page shows the job hunt diagram ([#1749](https://github.com/iamharryliu/vigilant-broccoli/pull/1749)).
- Each application has a versioned résumé, previewable as a PDF, a versioned cover letter and a structured application brief ([#1439](https://github.com/iamharryliu/vigilant-broccoli/pull/1439), [#1447](https://github.com/iamharryliu/vigilant-broccoli/pull/1447), [#1450](https://github.com/iamharryliu/vigilant-broccoli/pull/1450), [#1451](https://github.com/iamharryliu/vigilant-broccoli/pull/1451)).
- Applications can be searched, marked as applied and colored by status, and runs execute concurrently in a capped queue ([#1462](https://github.com/iamharryliu/vigilant-broccoli/pull/1462), [#1501](https://github.com/iamharryliu/vigilant-broccoli/pull/1501), [#1430](https://github.com/iamharryliu/vigilant-broccoli/pull/1430)).
- New Notes, Tasks and Matches pages: Matches scores LinkedIn search results against career skills, with inline sort and filters ([#1577](https://github.com/iamharryliu/vigilant-broccoli/pull/1577), [#1579](https://github.com/iamharryliu/vigilant-broccoli/pull/1579), [#1584](https://github.com/iamharryliu/vigilant-broccoli/pull/1584)).
- Tasks: new items go to the top, can be dragged to reorder and refresh when the tab regains focus. Deleting a task asks for confirmation, and delete is hidden in demo mode ([#1587](https://github.com/iamharryliu/vigilant-broccoli/pull/1587), [#1588](https://github.com/iamharryliu/vigilant-broccoli/pull/1588), [#1607](https://github.com/iamharryliu/vigilant-broccoli/pull/1607)).
- Matches recognises Go and C (matched case-sensitively), merges related tools such as Next.js, GitHub Actions and Terraform into one skill, and adds observability, multi-tenancy, MCP and computer vision. A scan now records the cards it skipped, with the reason, in the database and the server log, and Clear all has trash icons ([#1669](https://github.com/iamharryliu/vigilant-broccoli/pull/1669)).

### grind-75-react

- New public app that shows each Grind 75 problem's Go, Python and TypeScript solutions side by side, as language tabs on mobile ([#1471](https://github.com/iamharryliu/vigilant-broccoli/pull/1471), [#1478](https://github.com/iamharryliu/vigilant-broccoli/pull/1478), [#1487](https://github.com/iamharryliu/vigilant-broccoli/pull/1487)).
- Browser back and forward now move through the app's URL state ([#1594](https://github.com/iamharryliu/vigilant-broccoli/pull/1594)).
- Solutions show only the languages ticked in a row of checkbox cards (Python by default) instead of every language at once, and each problem's title links to its LeetCode page above a walkthrough with its type, technique and time and space complexity from the Grind 75 table. Java and C# solutions were added for the first 12 problems ([#1792](https://github.com/iamharryliu/vigilant-broccoli/pull/1792)).

### photography-react

- New public photo gallery at photography.harryliu.dev with an album grid, album pages and a lightbox viewer ([#1592](https://github.com/iamharryliu/vigilant-broccoli/pull/1592)).
- Albums and photos show in uncropped masonry columns with only cover images on the album list, and albums have real URLs like `/summer-trip`; old `#/` links still redirect ([#1658](https://github.com/iamharryliu/vigilant-broccoli/pull/1658)).

### project-overview

- The Deployments page stacks each pull request's details above its app links at every width, matching the phone layout, instead of a details-left, apps-right row ([#1788](https://github.com/iamharryliu/vigilant-broccoli/pull/1788)).
- The Deployments page keeps each pull request as a row with details left and app links right on phones too, wrapping long branch names and links ([#1781](https://github.com/iamharryliu/vigilant-broccoli/pull/1781)).
- The Deployments page lists pull requests one per row at every width, and from medium screens up each row puts the title, branch and author on the left and the app links on the right ([#1772](https://github.com/iamharryliu/vigilant-broccoli/pull/1772)).
- The Deployments page shows the commit and deploy age once per pull request next to the author, makes each app name the link to its preview with the same icon as its project-overview card, adds a copy button beside the branch name and tightens the card spacing ([#1768](https://github.com/iamharryliu/vigilant-broccoli/pull/1768)).
- The home page's Monitoring section now links to the repository's open pull requests and GitHub Actions runs on GitHub, between Status and Deployments ([#1753](https://github.com/iamharryliu/vigilant-broccoli/pull/1753)).
- The projects site app is now called Project Overview (`project-overview`, formerly `pages-index`), and its staging build publishes to a new `staging-project-overview` Cloudflare Pages project behind the same staging-projects address; the public sites and their pages are unchanged ([#1742](https://github.com/iamharryliu/vigilant-broccoli/pull/1742)).

- Pressing `/` or clicking the search icon at the right of the header on the projects site opens a fuzzy-search dialog to jump to any page, app, game, Docker image, npm package or API service, and the site now uses plain paths such as `/status` instead of `#/status` (old `#/` links redirect) ([#1741](https://github.com/iamharryliu/vigilant-broccoli/pull/1741)).
- The Project Graph page draws the public apps and the libs they depend on, like nx graph, and also shows which apps embed or call other apps, including local-manager and mobile-manager, with a toggle per dependency kind; each app README lists these under App Dependencies ([#1718](https://github.com/iamharryliu/vigilant-broccoli/pull/1718), [#1725](https://github.com/iamharryliu/vigilant-broccoli/pull/1725)).
- Project Overview now also deploys to Cloudflare Pages: an Access-gated staging site at staging-projects.vigilant-broccoli.app on every main push, and production through the staging-to-production release. The live hostnames still serve from GitHub Pages until they move over ([#1722](https://github.com/iamharryliu/vigilant-broccoli/pull/1722)).
- The Games page moved to games.vigilant-broccoli.app and the Upptime history site to uptime.vigilant-broccoli.app; the old harryliu.dev hosts no longer resolve ([#1694](https://github.com/iamharryliu/vigilant-broccoli/pull/1694)).
- The projects site moved to projects.vigilant-broccoli.app. Old projects.harryliu.dev links redirect there and keep their page ([#1684](https://github.com/iamharryliu/vigilant-broccoli/pull/1684)).
- New Changelog page lists these entries, linked from the home page, with each month as a collapsible section titled like November 2026, newest open and animated as it toggles ([#1586](https://github.com/iamharryliu/vigilant-broccoli/pull/1586), [#1660](https://github.com/iamharryliu/vigilant-broccoli/pull/1660)).
- New Private section after Demo lists owner-only apps, and Web Terminal moved there ([#1606](https://github.com/iamharryliu/vigilant-broccoli/pull/1606)).
- Games sit after Web Applications, and the Status page drops its updated-date line ([#1396](https://github.com/iamharryliu/vigilant-broccoli/pull/1396), [#1483](https://github.com/iamharryliu/vigilant-broccoli/pull/1483)).
- The Deployments page refreshes itself every 5 minutes while visible, so the Refresh button is gone. Each app has one Preview link with its commit and deploy age, and an empty list says whether there are no open pull requests or none have a preview yet ([#1663](https://github.com/iamharryliu/vigilant-broccoli/pull/1663)).
- The Deployments page moved from `harryliu.dev` to `deployments.vigilant-broccoli.app`, and the Status page to `status.vigilant-broccoli.app`, with no redirect from the old addresses ([#1687](https://github.com/iamharryliu/vigilant-broccoli/pull/1687), [#1691](https://github.com/iamharryliu/vigilant-broccoli/pull/1691)).

### docs-md

- A local, editable Docs MD (`pnpm docs-md:docker:up`, or `docs-md:serve-editable` on the host) lets you create, rename or move (with a folder picker), delete and drag notes between folders in `notes/`, edit a note in an autosaving dialog, create a note from an uploaded CSV or text file, and ask AI to edit a note; the deployed sites stay read-only ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- Long documents keep a sticky action bar with a title that fades in on scroll. The in-app back button retraces file navigation, and browser back and forward work too ([#1594](https://github.com/iamharryliu/vigilant-broccoli/pull/1594)).
- Several files can be selected at once, and the graph has settings for scope, hop count and forces ([#1594](https://github.com/iamharryliu/vigilant-broccoli/pull/1594)).
- On desktop the sidebar slides away for full-width reading, from its panel icon or `f`. The graph opens from the content bar or `g` and shares its top bar and menu, whose items now have icons ([#1650](https://github.com/iamharryliu/vigilant-broccoli/pull/1650)).
- The graph opens without a top bar and stays open on the start page, keeps the open note centered and highlights it and hovered notes with soft glows. Its settings add color schemes from Sanzo Wada's _A Dictionary of Color Combinations_ (No. 321 by default) and a node glow switch, and it now defaults to 4 hops ([#1657](https://github.com/iamharryliu/vigilant-broccoli/pull/1657)).

- Docs MD, Agent Context, Grind 75, Component Library, Text Tools, Utilities, Waiting Games and Pomodoro, with their staging sites, moved from `harryliu.dev` to `<site>.vigilant-broccoli.app` (`components`, `context`, `docs`, `grind-75`, `pomodoro`, `text-tools`, `utilities`, `waiting`) with no redirect from the old addresses ([#1673](https://github.com/iamharryliu/vigilant-broccoli/pull/1673)).
- Docs MD moved back to `docs.harryliu.dev` (staging `staging-docs.harryliu.dev`), with no redirect from `docs.vigilant-broccoli.app`; the other tool sites stay on `vigilant-broccoli.app` ([#1683](https://github.com/iamharryliu/vigilant-broccoli/pull/1683)).

### context-md

- Browser back and forward switch between files ([#1594](https://github.com/iamharryliu/vigilant-broccoli/pull/1594)).
- The sidebar can be hidden on desktop from its panel icon or `f` ([#1650](https://github.com/iamharryliu/vigilant-broccoli/pull/1650)).
- The graph keeps the open note centered, highlights it and hovered notes with soft glows, and adds color schemes from Sanzo Wada's _A Dictionary of Color Combinations_ (No. 321 by default) and a node glow switch to its settings ([#1657](https://github.com/iamharryliu/vigilant-broccoli/pull/1657)).

### bookmarks-react

- The phone menu drawer closes when you tap outside it ([#1826](https://github.com/iamharryliu/vigilant-broccoli/pull/1826)).
- Bookmarks and its staging site moved to `bookmarks.vigilant-broccoli.app` and `staging-bookmarks.vigilant-broccoli.app` with no redirect from the `harryliu.dev` addresses. Saved bookmarks stay in the old address's browser storage, so Export them there and Import them on the new one ([#1666](https://github.com/iamharryliu/vigilant-broccoli/pull/1666)).
- Bookmarks and Settings sit in hearth's sidebar, which becomes a menu drawer on phones, with Add bookmark and Help as items too. Settings lives at `/settings`, picks System, Light or Dark with the shared theme control, and holds Export, Import, Clear all and Reset to default as icon buttons that confirm in a dialog ([#1665](https://github.com/iamharryliu/vigilant-broccoli/pull/1665), [#1671](https://github.com/iamharryliu/vigilant-broccoli/pull/1671), [#1676](https://github.com/iamharryliu/vigilant-broccoli/pull/1676), [#1681](https://github.com/iamharryliu/vigilant-broccoli/pull/1681)).
- The Manage tab is folded into Bookmarks: a pencil beside the search field switches the list to rows with edit and delete buttons, a plus button adds a bookmark, and the search filters by label or link. Only the Grouped and Rows views remain, and group headings use one medium weight in every view ([#1667](https://github.com/iamharryliu/vigilant-broccoli/pull/1667), [#1671](https://github.com/iamharryliu/vigilant-broccoli/pull/1671), [#1679](https://github.com/iamharryliu/vigilant-broccoli/pull/1679), [#1699](https://github.com/iamharryliu/vigilant-broccoli/pull/1699)).
- Import is two steps: paste or load JSON (the rules are in the textarea hint, with Choose file beside Set to default JSON), then Submit and choose Merge or Replace with an explanation and counts for each ([#1671](https://github.com/iamharryliu/vigilant-broccoli/pull/1671), [#1677](https://github.com/iamharryliu/vigilant-broccoli/pull/1677)).
- Dropping a link onto the page opens the Add dialog with its URL and the hostname as the label, and Help opens a centered dialog that explains drag and drop, favorites, local-only storage and import modes ([#1670](https://github.com/iamharryliu/vigilant-broccoli/pull/1670), [#1671](https://github.com/iamharryliu/vigilant-broccoli/pull/1671)).
- The default list is curated: generic browser links from the local manager (dev vendor consoles, Google, Proton, AI tools, messaging, learning), leaving out personal accounts and the repo's own apps. It comes from a `default-bookmarks.json` file served beside the app, which the new `iamharryliu/bookmarks-react` Docker image lets a team replace with a mounted file ([#1437](https://github.com/iamharryliu/vigilant-broccoli/pull/1437), [#1665](https://github.com/iamharryliu/vigilant-broccoli/pull/1665), [#1668](https://github.com/iamharryliu/vigilant-broccoli/pull/1668), [#1676](https://github.com/iamharryliu/vigilant-broccoli/pull/1676)).
- Dialogs on phones are inset with rounded corners, and their headers stay pinned while bodies scroll. Deleting a bookmark asks for confirmation in a dialog instead of a browser prompt. Badges at the left and right edges show an inset ring on hover or focus instead of being clipped ([#1672](https://github.com/iamharryliu/vigilant-broccoli/pull/1672), [#1677](https://github.com/iamharryliu/vigilant-broccoli/pull/1677), [#1678](https://github.com/iamharryliu/vigilant-broccoli/pull/1678)).

### weather-next

- The weather card is embedded in the local and mobile managers from one deployed source, and any site may frame it ([#1549](https://github.com/iamharryliu/vigilant-broccoli/pull/1549), [#1552](https://github.com/iamharryliu/vigilant-broccoli/pull/1552)).
- Weather and its staging site moved to `weather.vigilant-broccoli.app` and `staging-weather.vigilant-broccoli.app` with no redirect from the `harryliu.dev` addresses ([#1685](https://github.com/iamharryliu/vigilant-broccoli/pull/1685)).
- Wind-resistant clothing now shows only for gusts above 50 km/h instead of for any cold day, rain clothing no longer shows for a trace of drizzle, and snow clothing follows measured snowfall instead of freezing rain ([#1752](https://github.com/iamharryliu/vigilant-broccoli/pull/1752)).

### balloono

- Balloono now lives at balloono.vigilant-broccoli.app, with staging at staging-balloono.vigilant-broccoli.app; the old harryliu.dev hosts no longer resolve ([#1694](https://github.com/iamharryliu/vigilant-broccoli/pull/1694)).
- Landscape handheld mode on mobile with a settings menu for mute, restart, CPU count and difficulty, and power-up levels in the HUD ([#1518](https://github.com/iamharryliu/vigilant-broccoli/pull/1518)).

### gravity-guy

- Gravity Guy and its staging site moved from `harryliu.dev` to `gravity-guy.vigilant-broccoli.app` and `staging-gravity-guy.vigilant-broccoli.app`, with no redirect from the old addresses ([#1688](https://github.com/iamharryliu/vigilant-broccoli/pull/1688)).

### web-terminal

- The web terminal moved to shell.vigilant-broccoli.app, alongside code-server at code.vigilant-broccoli.app; the old harryliu.dev hosts no longer resolve ([#1708](https://github.com/iamharryliu/vigilant-broccoli/pull/1708)).
- The searchable Dev menu holds every repo skill, including `/local-create-pr-claude` and `/local-update-pr-claude`; `/local-session-status` and `/local-session-retry-publish` run on tap while the PR skills still wait for a prompt, and the unused keys are gone from the bar ([#1639](https://github.com/iamharryliu/vigilant-broccoli/pull/1639), [#1653](https://github.com/iamharryliu/vigilant-broccoli/pull/1653), [#1682](https://github.com/iamharryliu/vigilant-broccoli/pull/1682)).
- The bar is a two-row grid so every key shows without scrolling, with the arrows laid out as on a keyboard and Esc at the top right, and the Claude PR skills moved to the Dev tab ([#1655](https://github.com/iamharryliu/vigilant-broccoli/pull/1655)).
- The mobile toolbar keeps the keys in use, with arrows and Tab on the bar, shortcut buttons for agent and Claude Code commands, and a full-screen All keys sheet ([#1481](https://github.com/iamharryliu/vigilant-broccoli/pull/1481), [#1484](https://github.com/iamharryliu/vigilant-broccoli/pull/1484), [#1502](https://github.com/iamharryliu/vigilant-broccoli/pull/1502), [#1504](https://github.com/iamharryliu/vigilant-broccoli/pull/1504), [#1505](https://github.com/iamharryliu/vigilant-broccoli/pull/1505), [#1507](https://github.com/iamharryliu/vigilant-broccoli/pull/1507)).
- Phones default to smaller text, with a remembered Text size control in the menu ([#1644](https://github.com/iamharryliu/vigilant-broccoli/pull/1644)).

### react-lib

- New `DatePicker`, a shadcn-style date picker that opens `Calendar` in a popover from a button and closes once a day is chosen ([#1771](https://github.com/iamharryliu/vigilant-broccoli/pull/1771)).
- New `Calendar`, a shadcn-style month calendar over `react-day-picker` that needs no stylesheet import and can highlight days without being selectable, and `ToggleChipGroup`, a multi-select group of round toggle buttons (circle, oval or an N-column grid), with demos in the component library ([#1767](https://github.com/iamharryliu/vigilant-broccoli/pull/1767)).
- Corner radius and fonts are now themeable like colors: setting `--radius`, `--font-sans` or `--font-mono` on a `ThemeScope` or `ThemeProvider` `style` restyles buttons, selects, menus, cards and text across the scope; the defaults look the same as before ([#1730](https://github.com/iamharryliu/vigilant-broccoli/pull/1730)).
- New `ListHeader` (a title with a trailing control on one row) and `SortSelect` (a "Sort:" label with a select), used by Google Tasks and Hearth's grocery list, with a demo in the component library ([#1740](https://github.com/iamharryliu/vigilant-broccoli/pull/1740)).
- `EllipsisCTA` actions accept an `icon`, and the default Update and Delete entries show a pencil and a trash can ([#1733](https://github.com/iamharryliu/vigilant-broccoli/pull/1733)).
- `CheckList`, `CheckListBase` and `CheckListPanel` moved out into their own `@vigilant-broccoli/react-lib-checklist` library, so editing the checklist no longer redeploys every UI app; apps import them from there and react-lib's next npm release no longer includes them ([#1717](https://github.com/iamharryliu/vigilant-broccoli/pull/1717)).
- New `CheckListPanel` pins a task list's controls and scrolls only the list; `CardContainer` gains `fill` to fill a height-bound parent and its `title` is now optional. `GoogleTasks` and Hearth's task list use the panel ([#1716](https://github.com/iamharryliu/vigilant-broccoli/pull/1716)).
- New `SignOutButton`, the standard sign-out action with a logout icon and a pending state for async handlers, with a demo in the component library ([#1693](https://github.com/iamharryliu/vigilant-broccoli/pull/1693)).
- New `ThemePreferenceControl`, a shared System/Light/Dark picker. Bookmarks and Hearth settings use it in place of their own copies, and Job Hunt's theme dropdown becomes the same segmented control ([#1681](https://github.com/iamharryliu/vigilant-broccoli/pull/1681)).
- `SearchableList` moved out of `react-lib-higher-level` into its own `@vigilant-broccoli/entry-directory` library and is now `EntryDirectory` (`EntryDirectoryRow`, `ENTRY_DIRECTORY_VIEW` and the matching types), and `Sidebar` moved into its own `@vigilant-broccoli/sidebar` library; apps import it from there. The chatbot library now exports `ConfirmDeleteDialog` ([#1680](https://github.com/iamharryliu/vigilant-broccoli/pull/1680)).
- An open Select closes when its trigger is tapped again on touch ([#1642](https://github.com/iamharryliu/vigilant-broccoli/pull/1642)).
- `/` focuses the page search in every app ([#1647](https://github.com/iamharryliu/vigilant-broccoli/pull/1647)).

### component-library

- The sandbox's phone menu drawer closes when you tap outside it ([#1826](https://github.com/iamharryliu/vigilant-broccoli/pull/1826)).
- The Notepad page shows the editor with the markdown preview toggle off and on ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- The Sign Out Button page adds a menu showing `SignOutLabel`, and the mobile home demo's sidebar uses it ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- New Calendar, Toggle Chip Group and Task Schedule Fields pages; the recurring-schedule picker now lives in `react-lib-tasks` ([#1767](https://github.com/iamharryliu/vigilant-broccoli/pull/1767)).
- New Graph page draws how the components depend on one another, sharing its layout and behavior with project-overview's Project Graph, and each component page's "Built with" list is now "Depends on" with a new "Used by" list. The sidebar groups Overview and Graph under Components, and new Checkbox Card Group and Hyperlink pages demo the new components ([#1792](https://github.com/iamharryliu/vigilant-broccoli/pull/1792)).

### react-lib-tasks

- The recurring-schedule picker hides its Reset button for Does not repeat, Daily, Weekdays, Weekends and Annually, where there is nothing to clear ([#1773](https://github.com/iamharryliu/vigilant-broccoli/pull/1773)).
- Every shared component now has a page, including new chatbot and file-explorer groups, and Button List, Icon Button, Input, Textarea and Toggle Group are split into their own pages. Each page has a Demo section and, for composed components, a Built with button list that opens the pages of the components it uses. Typography moved to the top of the sidebar, above Components, and the Theme Preference Control has its own page ([#1680](https://github.com/iamharryliu/vigilant-broccoli/pull/1680), [#1681](https://github.com/iamharryliu/vigilant-broccoli/pull/1681)).
- Checklist rows support drag reorder, animated completion and a standard ellipsis menu with confirmed delete ([#1587](https://github.com/iamharryliu/vigilant-broccoli/pull/1587), [#1607](https://github.com/iamharryliu/vigilant-broccoli/pull/1607)).
- FileExplorer gained file previews, image thumbnails, multi-select, a right-click menu, keyboard navigation and a modal image and PDF viewer ([#1514](https://github.com/iamharryliu/vigilant-broccoli/pull/1514), [#1520](https://github.com/iamharryliu/vigilant-broccoli/pull/1520), [#1530](https://github.com/iamharryliu/vigilant-broccoli/pull/1530), [#1562](https://github.com/iamharryliu/vigilant-broccoli/pull/1562)).
- Notepad and whiteboard text persists with its Yjs state, so reloads and rejoins no longer lose edits ([#1503](https://github.com/iamharryliu/vigilant-broccoli/pull/1503)).
- Global shortcuts are ignored while typing or with a dialog open ([#1397](https://github.com/iamharryliu/vigilant-broccoli/pull/1397)).
- `FileExplorer` is no longer exported. It moved to its own library, so the next release drops it from react-lib ([#1596](https://github.com/iamharryliu/vigilant-broccoli/pull/1596)).
- `SegmentedControl` now matches `Tabs` (muted track with a sliding selection pill) and selects with the arrow keys, Home and End. The new `ToggleGroup` holds that shared look ([#1664](https://github.com/iamharryliu/vigilant-broccoli/pull/1664)).
- The sidebar dark mode toggle is replaced by a Settings page with a System/Light/Dark theme picker ([#1692](https://github.com/iamharryliu/vigilant-broccoli/pull/1692)).
- The Checklist page moved from the react-lib group to its own react-lib-checklist group ([#1717](https://github.com/iamharryliu/vigilant-broccoli/pull/1717)).
- New Components landing page with path navigation and a nested icon sidebar ([#1631](https://github.com/iamharryliu/vigilant-broccoli/pull/1631)).

### react-lib-crud-list

- `CRUDItemList` gains `leadingItemActions` for ellipsis entries placed before Update ([#1733](https://github.com/iamharryliu/vigilant-broccoli/pull/1733)).
- `CRUDItemList` gains `chevronAfterActions` to put the expand chevron after the ellipsis menu ([#1796](https://github.com/iamharryliu/vigilant-broccoli/pull/1796)).

### react-lib-media

- New `ImageGallery` shows a list of images with a call to action as masonry columns, justified rows or a shuffled stack you page through with the arrow keys, demoed in the component library ([#1658](https://github.com/iamharryliu/vigilant-broccoli/pull/1658)).

### chat

- New private chat app on Vercel: a chatbot with knowledge base search, spoken replies and voice input, sharing its UI and settings with local-manager-next ([#1567](https://github.com/iamharryliu/vigilant-broccoli/pull/1567), [#1568](https://github.com/iamharryliu/vigilant-broccoli/pull/1568), [#1570](https://github.com/iamharryliu/vigilant-broccoli/pull/1570), [#1572](https://github.com/iamharryliu/vigilant-broccoli/pull/1572), [#1573](https://github.com/iamharryliu/vigilant-broccoli/pull/1573)).

### local-manager-next

- A Docs page and a "Docs (Local)" quick link open the editable Docs MD, served by the local cluster at `docs.vigilant-broccoli.internal`, inside the manager ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- The Create calendar event link is named "Calendar - Add event" and the Event calendars link "Calendar - Subscribe", so the bookmarks dragged to the bar are told apart ([#1807](https://github.com/iamharryliu/vigilant-broccoli/pull/1807)).
- The notepad (its page, dialog and home tab) has an eye button, and Cmd/Ctrl+Shift+V, that toggles a rendered markdown preview ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- The Kanban page frames the board from Tasks, signed in with the manager's own session, so it shows the same boards and no longer has a separate native board ([#1779](https://github.com/iamharryliu/vigilant-broccoli/pull/1779)).
- The embedded calendar now shows event times in your current timezone instead of always Copenhagen time ([#1751](https://github.com/iamharryliu/vigilant-broccoli/pull/1751)).
- Local services now live under vigilant-broccoli.internal (manager, grafana, loki, images, headlamp, argocd and job-hunt), so they no longer share names with the public vigilant-broccoli.app hosts; update `/etc/hosts` from `infrastructure/local/hosts` and rerun the k3s apply ([#1715](https://github.com/iamharryliu/vigilant-broccoli/pull/1715)).
- Settings is now split into Appearance, Keyboard Shortcuts and Account sections. The keyboard shortcuts cheatsheet is a table, and Sign Out moved from the sidebar to the Account section ([#1693](https://github.com/iamharryliu/vigilant-broccoli/pull/1693)).
- New CMS page browses, previews, uploads to and deletes from Cloudflare R2, including whole folders ([#1512](https://github.com/iamharryliu/vigilant-broccoli/pull/1512), [#1593](https://github.com/iamharryliu/vigilant-broccoli/pull/1593)).
- The chatbot has a RAG knowledge base with drag-and-drop uploads, Markdown code blocks and confirmed chat deletion ([#1556](https://github.com/iamharryliu/vigilant-broccoli/pull/1556), [#1560](https://github.com/iamharryliu/vigilant-broccoli/pull/1560), [#1557](https://github.com/iamharryliu/vigilant-broccoli/pull/1557), [#1563](https://github.com/iamharryliu/vigilant-broccoli/pull/1563)).
- New file converter, connection world map, security news page, and iCal and web page event sources ([#1472](https://github.com/iamharryliu/vigilant-broccoli/pull/1472), [#1379](https://github.com/iamharryliu/vigilant-broccoli/pull/1379), [#1399](https://github.com/iamharryliu/vigilant-broccoli/pull/1399)).
- Cloud services, local services, text tools and music moved into their own apps ([#1429](https://github.com/iamharryliu/vigilant-broccoli/pull/1429), [#1529](https://github.com/iamharryliu/vigilant-broccoli/pull/1529)).
- The home Tasks card embeds tasks.harryliu.dev in place of the native list ([#1600](https://github.com/iamharryliu/vigilant-broccoli/pull/1600), [#1601](https://github.com/iamharryliu/vigilant-broccoli/pull/1601)).
- Deleting a storage demo file asks for confirmation in a dialog instead of a browser prompt ([#1672](https://github.com/iamharryliu/vigilant-broccoli/pull/1672)).
- Kanban and to-do lists delete through the standard ellipsis menu ([#1607](https://github.com/iamharryliu/vigilant-broccoli/pull/1607)).
- Kanban boards sync through Supabase instead of MongoDB and share their boards with the Tasks app's Google mode, so the same boards show in both ([#1777](https://github.com/iamharryliu/vigilant-broccoli/pull/1777)).
- The CI Management tab is removed, since the status site shows the same information ([#1633](https://github.com/iamharryliu/vigilant-broccoli/pull/1633)).
- The settings page's dark mode button is now a System/Light/Dark theme picker, which also sets the theme for cloud services, local services and music ([#1692](https://github.com/iamharryliu/vigilant-broccoli/pull/1692)).

### employee-handler

- The sidebar's sign-out item reads "Sign out" instead of "Logout" ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- The sidebar dark mode toggle is gone; the theme is picked (System/Light/Dark) on the Settings page instead ([#1692](https://github.com/iamharryliu/vigilant-broccoli/pull/1692)).

### mobile-manager-next

- The menu drawer closes when you tap outside it ([#1826](https://github.com/iamharryliu/vigilant-broccoli/pull/1826)).
- The home Notepad tab has an eye button, and Cmd/Ctrl+Shift+V, that toggles a rendered markdown preview ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- The sidebar's Sign out row uses the shared sign-out icon and label, still collapsing to its icon on the desktop rail ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- The Language tab's word-type bar is a toggle group with a new Seen option that holds the seen words and Clear all, and the Opposite button is an outline button below the words ([#1797](https://github.com/iamharryliu/vigilant-broccoli/pull/1797)).
- The embedded calendar now shows event times in your current timezone instead of always Copenhagen time ([#1751](https://github.com/iamharryliu/vigilant-broccoli/pull/1751)).
- A Settings page in the sidebar lets you choose the System, Light or Dark theme ([#1748](https://github.com/iamharryliu/vigilant-broccoli/pull/1748)).
- Selecting text in the Language tab, or generating an example sentence there, now speaks it right away in that row's language at the tab's 0.75× speed ([#1719](https://github.com/iamharryliu/vigilant-broccoli/pull/1719)).
- New Language tab on the home screen shows a random everyday word in English, Swedish, French, Spanish and Chinese, with speech, synonyms, an opposite word and example sentences ([#1616](https://github.com/iamharryliu/vigilant-broccoli/pull/1616)).
- Instagram appears in the Leisure apps, and embed-flagged links open in an in-app page ([#1598](https://github.com/iamharryliu/vigilant-broccoli/pull/1598), [#1398](https://github.com/iamharryliu/vigilant-broccoli/pull/1398)).
- The Tasks tab embeds tasks.harryliu.dev inside a matching border. Voice input, AI task creation and the bottom-sheet create dialog are gone from it ([#1602](https://github.com/iamharryliu/vigilant-broccoli/pull/1602), [#1612](https://github.com/iamharryliu/vigilant-broccoli/pull/1612)).
- Google Tasks and Calendar stay connected past the hourly token expiry ([#1524](https://github.com/iamharryliu/vigilant-broccoli/pull/1524)).
- Clearing seen words in language learning asks for confirmation in a dialog instead of a browser prompt ([#1672](https://github.com/iamharryliu/vigilant-broccoli/pull/1672)).
- The Tasks and Weather tabs no longer show blank gaps between tasks or oversized weather rows on iPhone when the page loads while another tab is open ([#1702](https://github.com/iamharryliu/vigilant-broccoli/pull/1702)).

### media-service

- New Fastify media service handles hearth's image processing ([#1383](https://github.com/iamharryliu/vigilant-broccoli/pull/1383)).

### socket-server-socketio

- New SSE transport with HTTP publishing for one-way consumers ([#1543](https://github.com/iamharryliu/vigilant-broccoli/pull/1543)).
- The socket server moved to `vigilant-broccoli.app` with no redirect from `harryliu.dev` ([#1710](https://github.com/iamharryliu/vigilant-broccoli/pull/1710)).

### whiteboard

- The shared board has an eye button, and Cmd/Ctrl+Shift+V, that toggles a rendered markdown preview of the room's text ([#1801](https://github.com/iamharryliu/vigilant-broccoli/pull/1801)).
- Whiteboard and its staging site moved from `harryliu.dev` to `whiteboard.vigilant-broccoli.app` and `staging-whiteboard.vigilant-broccoli.app` with no redirect from the old addresses ([#1686](https://github.com/iamharryliu/vigilant-broccoli/pull/1686)).

### findme

- FindMe now lives at findme.vigilant-broccoli.app, with staging at staging-findme.vigilant-broccoli.app; the old harryliu.dev hosts no longer resolve ([#1694](https://github.com/iamharryliu/vigilant-broccoli/pull/1694)).

### vb-express

- Calendar parsing now works out each time's UTC offset from the place where it happens, including daylight saving, so a Copenhagen to Keflavík flight no longer shifts by an hour, from pasted text or a screenshot. Repeated legs and invented whole-trip events are dropped ([#1700](https://github.com/iamharryliu/vigilant-broccoli/pull/1700), [#1701](https://github.com/iamharryliu/vigilant-broccoli/pull/1701)).
- The API is now served at api.vigilant-broccoli.app, with staging at staging-api.vigilant-broccoli.app; the old harryliu.dev API hosts are now removed ([#1712](https://github.com/iamharryliu/vigilant-broccoli/pull/1712), [#1714](https://github.com/iamharryliu/vigilant-broccoli/pull/1714)).
- The production API at api.vigilant-broccoli.app stops returning 525 errors after its Fly certificate validation DNS records were added ([#1747](https://github.com/iamharryliu/vigilant-broccoli/pull/1747)).

### personal-website-react

- The phone menu drawer closes when you tap outside it ([#1826](https://github.com/iamharryliu/vigilant-broccoli/pull/1826)).
- The email signatures end with a Best regards closing ([#1795](https://github.com/iamharryliu/vigilant-broccoli/pull/1795)).

### sandbox

- Sign out on the Google sign-in page has a logout icon ([#1800](https://github.com/iamharryliu/vigilant-broccoli/pull/1800)).
- The Google sign-in test page moved to sandbox.vigilant-broccoli.app so it stays same-site with the staging API; the old harryliu.dev host no longer resolves ([#1712](https://github.com/iamharryliu/vigilant-broccoli/pull/1712)).

### docs-explorer

- A Markdown, Checklist and Graph view control sits where the graph button was, and the ellipsis menu no longer lists the view modes; its actions run in create, read, update, delete order, and the sidebar has a right-click menu with Share ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- The graph reopens after a refresh if it was open over a note, the checklist's "checked / Reset" summary (with a reset icon) floats as a translucent card at the top right on desktop, and a checklist's tables now render like the Markdown view's ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- When a host turns editing on, the sidebar can create files, rename or move them from a dialog with a folder picker, delete files and folders, and drag files between folders without collapsing the open folders ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- Opening a note from the sidebar closes the graph, like clicking a graph node, so the graph acts as its own view; reopen it from the toggle or `g` ([#1806](https://github.com/iamharryliu/vigilant-broccoli/pull/1806)).
- Markdown and checklists read more compactly on phones: smaller text and headings, tighter spacing and narrower padding, with long links and code wrapping instead of running off the screen; tablets and desktops look the same as before ([#1755](https://github.com/iamharryliu/vigilant-broccoli/pull/1755)).
- Notes in the Docs Explorer can be shared: a Share item in the note's ellipsis menu (when the host supplies a link) opens a dialog with a copyable link and a QR code ([#1726](https://github.com/iamharryliu/vigilant-broccoli/pull/1726)).
- The graph camera glides when using the zoom buttons, keys and reset ([#1721](https://github.com/iamharryliu/vigilant-broccoli/pull/1721)).
- The sticky bar keeps a note's title for collapsed and list aggregate views ([#1723](https://github.com/iamharryliu/vigilant-broccoli/pull/1723)).
- The top bar also names the subsection you have scrolled into after the note's title, such as "Leet Code › Notes" ([#1792](https://github.com/iamharryliu/vigilant-broccoli/pull/1792)).

### sidebar

- The open drawer closes on Escape, and hearth's also closes on a press outside it, so a dropdown or menu on the page no longer opens over a drawer that stays up ([#1825](https://github.com/iamharryliu/vigilant-broccoli/pull/1825)).
- A long sidebar smooth-scrolls the current page's row to the top of the list when the page loads or changes and when its group finishes expanding ([#1792](https://github.com/iamharryliu/vigilant-broccoli/pull/1792)).

### entry-directory

- Group headings in `EntryDirectory` (Bookmarks) now use one medium-weight heading style in every view, including Rows ([#1699](https://github.com/iamharryliu/vigilant-broccoli/pull/1699)).

### dotfiles

- `local-session-cleanup` also stops the servers and containers the invoking conversation started, reporting each one ([#1829](https://github.com/iamharryliu/vigilant-broccoli/pull/1829)).
- `localcleanup` now removes Claude worktrees instantly by renaming each to a hidden `.trash-*` directory and deleting it in the background, measuring their sizes in parallel and sweeping leftovers from an interrupted run; `--keep-dirty` and locked worktrees are still skipped ([#1690](https://github.com/iamharryliu/vigilant-broccoli/pull/1690)).
- `localcleanup` also deletes local branches except main and any still checked out in a worktree, and its summary lists how many were deleted and kept. It now removes worktrees with uncommitted changes by default; `--keep-dirty` skips them ([#1656](https://github.com/iamharryliu/vigilant-broccoli/pull/1656)).
- `cheatsheet` and `pnpm cheatsheet` open an interactive picker: arrow keys browse header groups, typing filters every command, Enter runs the pick (asking for arguments first when it takes any), and Esc or Ctrl-C quits ([#1659](https://github.com/iamharryliu/vigilant-broccoli/pull/1659)).
- New `/svenska` skill turns Swedish practice replies on and off per conversation, and `/serve-local` checks out a PR and serves its app after freeing the port ([#1703](https://github.com/iamharryliu/vigilant-broccoli/pull/1703), [#1732](https://github.com/iamharryliu/vigilant-broccoli/pull/1732)).
- `pnpm deploy:local` starts Docker Desktop and waits up to 2 minutes when Docker is not running, so the job-hunt-next rebuild no longer fails after the PM2 reloads ([#1745](https://github.com/iamharryliu/vigilant-broccoli/pull/1745)).
- The Hammerspoon Space grid has named Spaces, a name chooser and a shortcut cheatsheet ([#1774](https://github.com/iamharryliu/vigilant-broccoli/pull/1774)).
- New `/local-session-cleanup` skill removes worktrees, branches and tmux sessions of finished PRs ([#1769](https://github.com/iamharryliu/vigilant-broccoli/pull/1769)).

### infrastructure

- The local k3s cluster serves `docs.vigilant-broccoli.internal`, proxied to the editable Docs MD container on port 4400 (add its line from `infrastructure/local/hosts` to `/etc/hosts`) ([#1811](https://github.com/iamharryliu/vigilant-broccoli/pull/1811)).
- Terraform now manages the `iamharryliu/iamharryliu` profile repo's settings and gives it a description, so the Project Overview GitHub page no longer shows "No description provided." for it ([#1731](https://github.com/iamharryliu/vigilant-broccoli/pull/1731)).
- The RabbitMQ management UI moved to `queue.vigilant-broccoli.app`, and Grafana and Loki moved to `vigilant-broccoli.app`, with no redirect from `harryliu.dev` ([#1705](https://github.com/iamharryliu/vigilant-broccoli/pull/1705), [#1707](https://github.com/iamharryliu/vigilant-broccoli/pull/1707)).
- Production now deploys on its own after a green staging deploy, once every staging site answers and the staging e2e and security suites pass, and notes, agent context and Grind 75 changes now go through that same staging-to-production release instead of separate staging-only workflows, and each release deploys only what changed since the last one; the unused `production` branch, its promotion setup and the manual promote workflow are gone ([#1756](https://github.com/iamharryliu/vigilant-broccoli/pull/1756), [#1764](https://github.com/iamharryliu/vigilant-broccoli/pull/1764)).
- Vault is served at vault.vigilant-broccoli.app with CI pointed at it, and the old harryliu.dev Vault, nx-cache and API hosts are removed ([#1711](https://github.com/iamharryliu/vigilant-broccoli/pull/1711), [#1714](https://github.com/iamharryliu/vigilant-broccoli/pull/1714)).

### cron-backup

- Every nightly backup (repo, Gitea, MongoDB, Supabase) is now written to both Google Cloud Storage and a private Cloudflare R2 bucket, each pruned to the last 7, and the weekly restore check verifies freshness and restores from both copies ([#1728](https://github.com/iamharryliu/vigilant-broccoli/pull/1728)).

### cron-prune-orphaned-services

- The orphaned services table links each provider to its dashboard and each orphan to its service page, and the PR body no longer ends with a workflow run link ([#1770](https://github.com/iamharryliu/vigilant-broccoli/pull/1770)).
- The orphaned services report in the job summary and the `chore/orphaned-services-todo-*` PR body is now a single provider and orphans table, or "No orphaned services.", instead of run details and full live lists ([#1757](https://github.com/iamharryliu/vigilant-broccoli/pull/1757)).

### agent-sandbox

- Agent runs no longer fail at start-up when GitHub rate-limits the shared runner address: the firewall's GitHub meta fetch is authenticated and fails fast when it errors, and any reply from api.github.com counts as reachable ([#1630](https://github.com/iamharryliu/vigilant-broccoli/pull/1630), [#1720](https://github.com/iamharryliu/vigilant-broccoli/pull/1720)).
- A finished agent run is no longer failed for touching backlog rows: agents declare follow-up `TODO.md` rows in their metadata and the runner adds them with fresh ids, while any other backlog line the agent changed is put back and flagged in the run summary and the PR's Concerns ([#1743](https://github.com/iamharryliu/vigilant-broccoli/pull/1743)).

### arduino

- New Zelda Song of Storms sketch for an Uno, with a macOS setup guide ([#1786](https://github.com/iamharryliu/vigilant-broccoli/pull/1786)).

### calendars

- The embedded calendar now shows event times in the viewer's timezone instead of always Copenhagen time ([#1751](https://github.com/iamharryliu/vigilant-broccoli/pull/1751)).

### ci-pr-security-review

- When Claude's reply cannot be used as a verdict, the run's log and Summary page now say why (for example, hit the turn limit, replied in prose, or returned the wrong shape) using only codes, counts and yes/no facts, never the reply itself, and the failure line names the reason ([#1804](https://github.com/iamharryliu/vigilant-broccoli/pull/1804)).

</details>

<details>
<summary>October 2026</summary>

### pages-index

- projects.harryliu.dev now serves the pages index, with the status page at status.harryliu.dev and a public preview deployments page at deployments.harryliu.dev ([#823](https://github.com/iamharryliu/vigilant-broccoli/pull/823), [#940](https://github.com/iamharryliu/vigilant-broccoli/pull/940), [#1204](https://github.com/iamharryliu/vigilant-broccoli/pull/1204)).
- New app README pages and a browser for public GitHub repositories, with relative links and images pointing back to GitHub ([#1161](https://github.com/iamharryliu/vigilant-broccoli/pull/1161)).
- Status and uptime share one native list that matches dark mode, and repo timeline controls are shareable with per-day values and keyboard navigation ([#1001](https://github.com/iamharryliu/vigilant-broccoli/pull/1001), [#1218](https://github.com/iamharryliu/vigilant-broccoli/pull/1218)).
- Docker image cards come from a registry checked against pushed images, and a shared Games collection has its own hostname ([#1298](https://github.com/iamharryliu/vigilant-broccoli/pull/1298), [#1367](https://github.com/iamharryliu/vigilant-broccoli/pull/1367)).

### personal-website-react

- Email signature icons stay readable on dark backgrounds, the desktop navbar stays opaque on scroll, and a Career Summary badge links to career.harryliu.dev ([#858](https://github.com/iamharryliu/vigilant-broccoli/pull/858), [#859](https://github.com/iamharryliu/vigilant-broccoli/pull/859), [#862](https://github.com/iamharryliu/vigilant-broccoli/pull/862), [#892](https://github.com/iamharryliu/vigilant-broccoli/pull/892), [#1133](https://github.com/iamharryliu/vigilant-broccoli/pull/1133), [#997](https://github.com/iamharryliu/vigilant-broccoli/pull/997)).

### vibecheck-lite-next

- New weather app at vibecheck-lite.harryliu.dev with preparation badges based on wind and precipitation ([#870](https://github.com/iamharryliu/vigilant-broccoli/pull/870), [#878](https://github.com/iamharryliu/vigilant-broccoli/pull/878), [#879](https://github.com/iamharryliu/vigilant-broccoli/pull/879), [#911](https://github.com/iamharryliu/vigilant-broccoli/pull/911)).

### calendars

- New public calendar directory at calendars.harryliu.dev, with tabs and per-calendar visibility toggles ([#922](https://github.com/iamharryliu/vigilant-broccoli/pull/922), [#1033](https://github.com/iamharryliu/vigilant-broccoli/pull/1033)).

### links

- New links.harryliu.dev with shareable quick links ([#866](https://github.com/iamharryliu/vigilant-broccoli/pull/866)).

### bookmarks-react

- New bookmark manager at bookmarks.harryliu.dev that stores bookmarks in the browser, seeded with the public links ([#1165](https://github.com/iamharryliu/vigilant-broccoli/pull/1165), [#1225](https://github.com/iamharryliu/vigilant-broccoli/pull/1225)).

### pomodoro-react

- New Pomodoro timer at pomodoro.harryliu.dev, with settings in a dialog and the surrounding stages shown ([#1173](https://github.com/iamharryliu/vigilant-broccoli/pull/1173), [#1194](https://github.com/iamharryliu/vigilant-broccoli/pull/1194)).

### job-hunt-next

- New self-hostable job applications app with a Docker image and a public Vercel demo, saving postings from a bookmarklet and opening the original posting ([#1294](https://github.com/iamharryliu/vigilant-broccoli/pull/1294), [#1296](https://github.com/iamharryliu/vigilant-broccoli/pull/1296), [#1297](https://github.com/iamharryliu/vigilant-broccoli/pull/1297), [#1301](https://github.com/iamharryliu/vigilant-broccoli/pull/1301), [#1307](https://github.com/iamharryliu/vigilant-broccoli/pull/1307), [#1362](https://github.com/iamharryliu/vigilant-broccoli/pull/1362)).

### balloono

- New multiplayer arena game with CPUs and sound, optional Google sign-in, online match stats and public rankings, a 3-2-1 countdown and rebindable keys ([#945](https://github.com/iamharryliu/vigilant-broccoli/pull/945), [#1116](https://github.com/iamharryliu/vigilant-broccoli/pull/1116), [#1349](https://github.com/iamharryliu/vigilant-broccoli/pull/1349)).

### gravity-guy

- New gravity runner with courses, up to four local players, online rooms and mobile play, deployed on Vercel ([#1351](https://github.com/iamharryliu/vigilant-broccoli/pull/1351), [#1363](https://github.com/iamharryliu/vigilant-broccoli/pull/1363), [#1364](https://github.com/iamharryliu/vigilant-broccoli/pull/1364), [#1368](https://github.com/iamharryliu/vigilant-broccoli/pull/1368), [#1373](https://github.com/iamharryliu/vigilant-broccoli/pull/1373)).

### hearth

- New In Season page shows fruits and vegetables for any month, marks just-in and last-chance produce, and adds produce to the grocery list ([#1202](https://github.com/iamharryliu/vigilant-broccoli/pull/1202), [#1203](https://github.com/iamharryliu/vigilant-broccoli/pull/1203), [#1207](https://github.com/iamharryliu/vigilant-broccoli/pull/1207), [#1212](https://github.com/iamharryliu/vigilant-broccoli/pull/1212), [#1213](https://github.com/iamharryliu/vigilant-broccoli/pull/1213)).
- AI edit assistant for the shared whiteboard, which is hardened against silent wipes and fits above the mobile keyboard ([#939](https://github.com/iamharryliu/vigilant-broccoli/pull/939), [#1206](https://github.com/iamharryliu/vigilant-broccoli/pull/1206), [#1120](https://github.com/iamharryliu/vigilant-broccoli/pull/1120)).
- Optional automatic recipe tagging ([#916](https://github.com/iamharryliu/vigilant-broccoli/pull/916)).

### findme

- New Map, Nearby and People tabs for browsing places without sharing your location ([#930](https://github.com/iamharryliu/vigilant-broccoli/pull/930), [#932](https://github.com/iamharryliu/vigilant-broccoli/pull/932)).

### web-terminal

- New phone-friendly web terminal at shell.harryliu.dev, with touch scrolling, momentum and a keyboard toolbar ([#1217](https://github.com/iamharryliu/vigilant-broccoli/pull/1217), [#1220](https://github.com/iamharryliu/vigilant-broccoli/pull/1220), [#1246](https://github.com/iamharryliu/vigilant-broccoli/pull/1246), [#1255](https://github.com/iamharryliu/vigilant-broccoli/pull/1255)).

### react-lib

- Every app follows the system theme, toggles dark mode with the d key without a wrong-theme flash, and shares one color transition ([#1188](https://github.com/iamharryliu/vigilant-broccoli/pull/1188), [#1189](https://github.com/iamharryliu/vigilant-broccoli/pull/1189), [#1190](https://github.com/iamharryliu/vigilant-broccoli/pull/1190), [#1191](https://github.com/iamharryliu/vigilant-broccoli/pull/1191), [#1197](https://github.com/iamharryliu/vigilant-broccoli/pull/1197), [#1199](https://github.com/iamharryliu/vigilant-broccoli/pull/1199)).
- New LinkCard, a phone keyboard toolbar with Undo and Redo, an accessible MultiSelect, and mermaid diagrams in the docs viewers ([#861](https://github.com/iamharryliu/vigilant-broccoli/pull/861), [#1256](https://github.com/iamharryliu/vigilant-broccoli/pull/1256), [#1115](https://github.com/iamharryliu/vigilant-broccoli/pull/1115)).
- Loading states render nothing instead of text, and the weather clock card animates its forecast ([#1237](https://github.com/iamharryliu/vigilant-broccoli/pull/1237), [#1180](https://github.com/iamharryliu/vigilant-broccoli/pull/1180)).

### vb-manager-next

- Renamed to local-manager-next ([#1313](https://github.com/iamharryliu/vigilant-broccoli/pull/1313)).
- Résumé tailoring chat grounded in career experience and project contributions, with one-page PDF validation, plus cover letters and a background job-applications runner ([#926](https://github.com/iamharryliu/vigilant-broccoli/pull/926), [#936](https://github.com/iamharryliu/vigilant-broccoli/pull/936), [#937](https://github.com/iamharryliu/vigilant-broccoli/pull/937), [#1290](https://github.com/iamharryliu/vigilant-broccoli/pull/1290), [#1291](https://github.com/iamharryliu/vigilant-broccoli/pull/1291)).
- New Music page, a Spotify playlist relationship graph, Canada and China holiday calendars, and a daily Facebook event-calendar sync ([#952](https://github.com/iamharryliu/vigilant-broccoli/pull/952), [#741](https://github.com/iamharryliu/vigilant-broccoli/pull/741), [#1017](https://github.com/iamharryliu/vigilant-broccoli/pull/1017), [#1018](https://github.com/iamharryliu/vigilant-broccoli/pull/1018), [#1096](https://github.com/iamharryliu/vigilant-broccoli/pull/1096)).
- PR preview deployments are listed in the manager apps, and embedded quick links open as in-app pages with inline favorites ([#1187](https://github.com/iamharryliu/vigilant-broccoli/pull/1187), [#1384](https://github.com/iamharryliu/vigilant-broccoli/pull/1384)).

### vb-manager-next-mobile

- Renamed to mobile-manager-next ([#1314](https://github.com/iamharryliu/vigilant-broccoli/pull/1314)).
- New Apps page that launches native apps from grouped tiles, a Weather tab, and Notepad, Quick Links and Tasks folded into home tabs ([#1109](https://github.com/iamharryliu/vigilant-broccoli/pull/1109), [#1111](https://github.com/iamharryliu/vigilant-broccoli/pull/1111), [#1265](https://github.com/iamharryliu/vigilant-broccoli/pull/1265), [#1093](https://github.com/iamharryliu/vigilant-broccoli/pull/1093)).
- The phone agenda opens at a red now line and event details slide up in a bottom sheet ([#1092](https://github.com/iamharryliu/vigilant-broccoli/pull/1092), [#1152](https://github.com/iamharryliu/vigilant-broccoli/pull/1152)).

### office-presence-service

- HTTP Events API mode and a public demo ([#1088](https://github.com/iamharryliu/vigilant-broccoli/pull/1088), [#1099](https://github.com/iamharryliu/vigilant-broccoli/pull/1099), [#1100](https://github.com/iamharryliu/vigilant-broccoli/pull/1100)).

### employee-handler

- The HTTP API is a zod contract with generated OpenAPI, the UI has an employee detail drawer, and demo visitors can skip sign-in ([#884](https://github.com/iamharryliu/vigilant-broccoli/pull/884), [#883](https://github.com/iamharryliu/vigilant-broccoli/pull/883), [#1153](https://github.com/iamharryliu/vigilant-broccoli/pull/1153)).

### code-server

- Runs Claude Code Remote Control and Codex solves, and prunes unused images ([#961](https://github.com/iamharryliu/vigilant-broccoli/pull/961), [#1304](https://github.com/iamharryliu/vigilant-broccoli/pull/1304), [#1339](https://github.com/iamharryliu/vigilant-broccoli/pull/1339)).

### apps

- Every deployed app has its own emoji icon, also on the Apple home screen ([#921](https://github.com/iamharryliu/vigilant-broccoli/pull/921)).
- llm-service, utilities-ui and waiting-games images are published to Docker Hub ([#1160](https://github.com/iamharryliu/vigilant-broccoli/pull/1160)).

</details>

<details>
<summary>September 2026</summary>

### personal-website-react

- The résumé PDF has a stable public URL ([#572](https://github.com/iamharryliu/vigilant-broccoli/pull/572), [#573](https://github.com/iamharryliu/vigilant-broccoli/pull/573)).
- The About page shows interests and profile links in tables, the contact page leads with a direct way to reach a person, and the site is named after its domain ([#691](https://github.com/iamharryliu/vigilant-broccoli/pull/691), [#692](https://github.com/iamharryliu/vigilant-broccoli/pull/692), [#706](https://github.com/iamharryliu/vigilant-broccoli/pull/706), [#707](https://github.com/iamharryliu/vigilant-broccoli/pull/707)).
- Restored the desktop navbar with a mobile-only drawer, and the mobile view is content-only ([#695](https://github.com/iamharryliu/vigilant-broccoli/pull/695), [#705](https://github.com/iamharryliu/vigilant-broccoli/pull/705)).

### pages-index

- New Repo Timeline page charts lines of code, commits and PRs by day or month, with a range selector, hover crosshair and remembered view ([#623](https://github.com/iamharryliu/vigilant-broccoli/pull/623), [#736](https://github.com/iamharryliu/vigilant-broccoli/pull/736)).
- New Claude Context page renders the agent docs as a linked graph, opening full-viewport in its own tab ([#628](https://github.com/iamharryliu/vigilant-broccoli/pull/628), [#689](https://github.com/iamharryliu/vigilant-broccoli/pull/689)).
- The status page shows every workflow badge, not just the first 30 ([#656](https://github.com/iamharryliu/vigilant-broccoli/pull/656)).

### hearth

- New receipt tracker that keeps each scanned receipt's merchant, quantities and tax ([#567](https://github.com/iamharryliu/vigilant-broccoli/pull/567)).
- New Activity Planner page with a calendar date-range picker, and in-progress kitchen work tracked as timed mise en place ([#743](https://github.com/iamharryliu/vigilant-broccoli/pull/743), [#678](https://github.com/iamharryliu/vigilant-broccoli/pull/678)).

### react-lib

- The notepad supports VS Code-style Tab indent and Option+arrow line moves ([#552](https://github.com/iamharryliu/vigilant-broccoli/pull/552)).
- New Quick Links panel and a shared pastebin for both manager apps, and the docs explorer tree opens and closes smoothly ([#586](https://github.com/iamharryliu/vigilant-broccoli/pull/586), [#607](https://github.com/iamharryliu/vigilant-broccoli/pull/607), [#602](https://github.com/iamharryliu/vigilant-broccoli/pull/602)).

### react-sandbox

- New demos for quick links, a mock-driven tasks list and the docs explorer ([#585](https://github.com/iamharryliu/vigilant-broccoli/pull/585), [#592](https://github.com/iamharryliu/vigilant-broccoli/pull/592), [#604](https://github.com/iamharryliu/vigilant-broccoli/pull/604)).

### vb-manager-next

- The dashboard shows sunrise, sunset and the moon phase, and the notifications panel slides in and out ([#578](https://github.com/iamharryliu/vigilant-broccoli/pull/578), [#647](https://github.com/iamharryliu/vigilant-broccoli/pull/647), [#648](https://github.com/iamharryliu/vigilant-broccoli/pull/648), [#577](https://github.com/iamharryliu/vigilant-broccoli/pull/577)).
- Synced calendar events get readable names in a chosen language, and event calendars open an inline Google Calendar preview ([#622](https://github.com/iamharryliu/vigilant-broccoli/pull/622)).
- A failed Kanban fetch no longer overwrites saved boards, the TODO editor no longer drops rows it cannot parse, and Fly.io login failures are shown ([#687](https://github.com/iamharryliu/vigilant-broccoli/pull/687), [#748](https://github.com/iamharryliu/vigilant-broccoli/pull/748), [#686](https://github.com/iamharryliu/vigilant-broccoli/pull/686)).

### vb-manager-next-mobile

- Same curated quick links and search as the desktop manager, full screen on phones ([#580](https://github.com/iamharryliu/vigilant-broccoli/pull/580), [#581](https://github.com/iamharryliu/vigilant-broccoli/pull/581), [#597](https://github.com/iamharryliu/vigilant-broccoli/pull/597)).
- Read a QR code from an uploaded image, and the app and Google Tasks share one login ([#610](https://github.com/iamharryliu/vigilant-broccoli/pull/610), [#608](https://github.com/iamharryliu/vigilant-broccoli/pull/608)).

### code-server

- code.harryliu.dev ships with the toolchain baked in, and can push branches and open PRs as the agent's GitHub App ([#554](https://github.com/iamharryliu/vigilant-broccoli/pull/554), [#615](https://github.com/iamharryliu/vigilant-broccoli/pull/615)).

### fastify

- Reusable honeypot spam trap for APIs and React forms ([#369](https://github.com/iamharryliu/vigilant-broccoli/pull/369)).

### common-node

- Callers choose a weather provider, defaulting to Open-Meteo ([#579](https://github.com/iamharryliu/vigilant-broccoli/pull/579)).

### observability

- New Grafana and Loki VM on AWS collects Fly app logs ([#641](https://github.com/iamharryliu/vigilant-broccoli/pull/641)).

### apps

- Browser tabs, history and bookmarks name the current page instead of just the app ([#558](https://github.com/iamharryliu/vigilant-broccoli/pull/558)).
- Deploys email the deployed PR's details ([#758](https://github.com/iamharryliu/vigilant-broccoli/pull/758)).

</details>

<details>
<summary>August 2026</summary>

### hearth

- The Food Planner became a dashboard with a shared grocery list, kitchen chores, kitchen notes, a meal calendar, kitchen events and recipes stored in Supabase, with Markdown and recipe import, export and bulk delete ([#393](https://github.com/iamharryliu/vigilant-broccoli/pull/393), [#420](https://github.com/iamharryliu/vigilant-broccoli/pull/420), [#423](https://github.com/iamharryliu/vigilant-broccoli/pull/423), [#424](https://github.com/iamharryliu/vigilant-broccoli/pull/424), [#425](https://github.com/iamharryliu/vigilant-broccoli/pull/425), [#427](https://github.com/iamharryliu/vigilant-broccoli/pull/427), [#428](https://github.com/iamharryliu/vigilant-broccoli/pull/428), [#431](https://github.com/iamharryliu/vigilant-broccoli/pull/431), [#440](https://github.com/iamharryliu/vigilant-broccoli/pull/440)).
- Where Is gained camera capture, printable QR labels you can save or share, an image carousel, a Finder-style browser view and editable images ([#289](https://github.com/iamharryliu/vigilant-broccoli/pull/289), [#290](https://github.com/iamharryliu/vigilant-broccoli/pull/290), [#296](https://github.com/iamharryliu/vigilant-broccoli/pull/296), [#312](https://github.com/iamharryliu/vigilant-broccoli/pull/312), [#442](https://github.com/iamharryliu/vigilant-broccoli/pull/442), [#445](https://github.com/iamharryliu/vigilant-broccoli/pull/445)).
- New Home dashboard with a whiteboard and calendar, an overhauled mobile layout with a hamburger drawer, and full-screen dialogs on mobile ([#448](https://github.com/iamharryliu/vigilant-broccoli/pull/448), [#302](https://github.com/iamharryliu/vigilant-broccoli/pull/302), [#313](https://github.com/iamharryliu/vigilant-broccoli/pull/313)).
- Uploads go straight to storage through presigned URLs, and pages load faster ([#307](https://github.com/iamharryliu/vigilant-broccoli/pull/307), [#309](https://github.com/iamharryliu/vigilant-broccoli/pull/309), [#310](https://github.com/iamharryliu/vigilant-broccoli/pull/310)).
- The shared whiteboard and notepad sync live with Yjs, showing each collaborator's cursor and caret ([#293](https://github.com/iamharryliu/vigilant-broccoli/pull/293), [#294](https://github.com/iamharryliu/vigilant-broccoli/pull/294), [#295](https://github.com/iamharryliu/vigilant-broccoli/pull/295), [#303](https://github.com/iamharryliu/vigilant-broccoli/pull/303), [#529](https://github.com/iamharryliu/vigilant-broccoli/pull/529)).
- Tapping a calendar slot on mobile opens the new-event form, and a failing invite no longer blocks sign-up ([#482](https://github.com/iamharryliu/vigilant-broccoli/pull/482), [#395](https://github.com/iamharryliu/vigilant-broccoli/pull/395)).

### pages-index

- Linked repositories' READMEs render in the app, status is grouped by environment, and breadcrumbs replace the back link ([#270](https://github.com/iamharryliu/vigilant-broccoli/pull/270), [#278](https://github.com/iamharryliu/vigilant-broccoli/pull/278)).
- Swagger docs for private services are published statically, and the Open Source page lists every Docker Hub image and links to a GitHub repo listing ([#279](https://github.com/iamharryliu/vigilant-broccoli/pull/279), [#373](https://github.com/iamharryliu/vigilant-broccoli/pull/373), [#467](https://github.com/iamharryliu/vigilant-broccoli/pull/467)).
- Tighter spacing and simpler card actions across pages ([#450](https://github.com/iamharryliu/vigilant-broccoli/pull/450), [#451](https://github.com/iamharryliu/vigilant-broccoli/pull/451), [#452](https://github.com/iamharryliu/vigilant-broccoli/pull/452), [#454](https://github.com/iamharryliu/vigilant-broccoli/pull/454), [#455](https://github.com/iamharryliu/vigilant-broccoli/pull/455)).

### docs-md

- The note graph shows links at rest and has force controls ([#357](https://github.com/iamharryliu/vigilant-broccoli/pull/357)).
- Search is faster thanks to a build-time index, table-of-contents links scroll smoothly, and the tab title follows the open file ([#525](https://github.com/iamharryliu/vigilant-broccoli/pull/525), [#512](https://github.com/iamharryliu/vigilant-broccoli/pull/512), [#534](https://github.com/iamharryliu/vigilant-broccoli/pull/534)).

### react-sandbox

- Reworked into a lite Storybook with a searchable sidebar that remembers its selection, plus dark mode and icon-mode settings ([#389](https://github.com/iamharryliu/vigilant-broccoli/pull/389), [#469](https://github.com/iamharryliu/vigilant-broccoli/pull/469), [#472](https://github.com/iamharryliu/vigilant-broccoli/pull/472)).

### react-lib

- The notepad syncs live across devices with collaboration-aware undo and redo ([#518](https://github.com/iamharryliu/vigilant-broccoli/pull/518), [#520](https://github.com/iamharryliu/vigilant-broccoli/pull/520)).
- New Tooltip and Callout components, a D key theme toggle, and a sidebar that keeps nested menus open on mobile ([#433](https://github.com/iamharryliu/vigilant-broccoli/pull/433), [#434](https://github.com/iamharryliu/vigilant-broccoli/pull/434), [#287](https://github.com/iamharryliu/vigilant-broccoli/pull/287), [#465](https://github.com/iamharryliu/vigilant-broccoli/pull/465), [#471](https://github.com/iamharryliu/vigilant-broccoli/pull/471)).

### vb-manager-next-mobile

- Locked to the owner, with streaming voice transcription that falls back to the server, an OCR scan page and a synced notepad ([#331](https://github.com/iamharryliu/vigilant-broccoli/pull/331), [#332](https://github.com/iamharryliu/vigilant-broccoli/pull/332), [#333](https://github.com/iamharryliu/vigilant-broccoli/pull/333), [#339](https://github.com/iamharryliu/vigilant-broccoli/pull/339), [#342](https://github.com/iamharryliu/vigilant-broccoli/pull/342), [#444](https://github.com/iamharryliu/vigilant-broccoli/pull/444)).
- Sidebar navigation shared with the desktop app, a My Calendar home page and event calendars with an agenda grouped by date ([#486](https://github.com/iamharryliu/vigilant-broccoli/pull/486), [#490](https://github.com/iamharryliu/vigilant-broccoli/pull/490), [#498](https://github.com/iamharryliu/vigilant-broccoli/pull/498), [#502](https://github.com/iamharryliu/vigilant-broccoli/pull/502), [#539](https://github.com/iamharryliu/vigilant-broccoli/pull/539)).

### vb-manager-next

- Event calendars sync across machines and can use Facebook page events as sources ([#401](https://github.com/iamharryliu/vigilant-broccoli/pull/401), [#403](https://github.com/iamharryliu/vigilant-broccoli/pull/403), [#404](https://github.com/iamharryliu/vigilant-broccoli/pull/404)).
- An AI chat tab edits the résumé JSON, and the résumé PDF matches harryliu.dev ([#405](https://github.com/iamharryliu/vigilant-broccoli/pull/405), [#384](https://github.com/iamharryliu/vigilant-broccoli/pull/384)).
- New percent- and URL-encoding tools, a Terraform Cloud status card, a Settings page with a shortcuts cheatsheet, and the text tools and API keys moved into the dev dashboard ([#315](https://github.com/iamharryliu/vigilant-broccoli/pull/315), [#385](https://github.com/iamharryliu/vigilant-broccoli/pull/385), [#509](https://github.com/iamharryliu/vigilant-broccoli/pull/509), [#530](https://github.com/iamharryliu/vigilant-broccoli/pull/530), [#345](https://github.com/iamharryliu/vigilant-broccoli/pull/345), [#346](https://github.com/iamharryliu/vigilant-broccoli/pull/346)).
- Shared Google Tasks UI with a completed-tasks view ([#535](https://github.com/iamharryliu/vigilant-broccoli/pull/535), [#536](https://github.com/iamharryliu/vigilant-broccoli/pull/536)).

### employee-handler

- New absences timeline, and leave and birthday sync to several targets, including Google Calendar ([#477](https://github.com/iamharryliu/vigilant-broccoli/pull/477), [#213](https://github.com/iamharryliu/vigilant-broccoli/pull/213), [#481](https://github.com/iamharryliu/vigilant-broccoli/pull/481)).

### llm-service

- Stops the upstream OpenAI stream when the client disconnects ([#326](https://github.com/iamharryliu/vigilant-broccoli/pull/326)).

### immich

- Self-hosted on AWS behind a Cloudflare Tunnel ([#513](https://github.com/iamharryliu/vigilant-broccoli/pull/513)).

### facebook-event-scraper

- New Playwright scraper for Facebook event groups ([#323](https://github.com/iamharryliu/vigilant-broccoli/pull/323)).

### dotfiles

- Hammerspoon and Karabiner-Elements turn Caps Lock into a Spaces grid navigator with live window previews ([#516](https://github.com/iamharryliu/vigilant-broccoli/pull/516), [#526](https://github.com/iamharryliu/vigilant-broccoli/pull/526), [#528](https://github.com/iamharryliu/vigilant-broccoli/pull/528)).
- Night Shift runs from sunset to sunrise ([#517](https://github.com/iamharryliu/vigilant-broccoli/pull/517)).

</details>

<details>
<summary>July 2026</summary>

### pages-index

- The GitHub Pages index is now a React app, with icons on the home and Open Source cards.

### personal-website-react

- Reached parity with the Angular site for dark mode, badges and the contact form, which now posts to the right endpoint ([#127](https://github.com/iamharryliu/vigilant-broccoli/pull/127), [#129](https://github.com/iamharryliu/vigilant-broccoli/pull/129)).
- Loads faster by replacing the FontAwesome CDN with bundled Lucide icons ([#244](https://github.com/iamharryliu/vigilant-broccoli/pull/244)).

### docs-md

- Select several files at once to read them together as collapsible checklists, gated behind a multi-select toggle ([#189](https://github.com/iamharryliu/vigilant-broccoli/pull/189), [#191](https://github.com/iamharryliu/vigilant-broccoli/pull/191), [#194](https://github.com/iamharryliu/vigilant-broccoli/pull/194)).
- Full-text search across note contents, alongside filename search ([#190](https://github.com/iamharryliu/vigilant-broccoli/pull/190)).
- New note graph view, with a local graph mode, replacing the Obsidian app ([#207](https://github.com/iamharryliu/vigilant-broccoli/pull/207), [#246](https://github.com/iamharryliu/vigilant-broccoli/pull/246)).
- Internal note links and table-of-contents jumps work, and notes load from a deploy-time snapshot instead of hitting GitHub's rate limit ([#187](https://github.com/iamharryliu/vigilant-broccoli/pull/187), [#193](https://github.com/iamharryliu/vigilant-broccoli/pull/193), [#196](https://github.com/iamharryliu/vigilant-broccoli/pull/196)).

### hearth

- New Food Planner page with Notes, Recipes and Inventory tabs, and a whiteboard ([#84](https://github.com/iamharryliu/vigilant-broccoli/pull/84)).

### cloud-8-skate-angular

- Gallery images load resized from Sanity instead of at full resolution ([#116](https://github.com/iamharryliu/vigilant-broccoli/pull/116)).

### recipe-scraper

- Scrape a recipe from an image, and blocked or bot-protected pages fail cleanly ([#86](https://github.com/iamharryliu/vigilant-broccoli/pull/86), [#99](https://github.com/iamharryliu/vigilant-broccoli/pull/99)).

### vb-manager-next

- Google Tasks and Calendar stay connected, with tokens refreshed server-side ([#136](https://github.com/iamharryliu/vigilant-broccoli/pull/136)).
- New split-view résumé editor on the career page, Base64 tools, GitHub Apps quick links, and a calmer dev dashboard that no longer floods shell commands ([#264](https://github.com/iamharryliu/vigilant-broccoli/pull/264), [#144](https://github.com/iamharryliu/vigilant-broccoli/pull/144), [#155](https://github.com/iamharryliu/vigilant-broccoli/pull/155), [#134](https://github.com/iamharryliu/vigilant-broccoli/pull/134)).

### resume

- The résumé PDF is generated from repository data, with a project experience section ([#222](https://github.com/iamharryliu/vigilant-broccoli/pull/222), [#255](https://github.com/iamharryliu/vigilant-broccoli/pull/255), [#257](https://github.com/iamharryliu/vigilant-broccoli/pull/257)).

### react-lib

- New leaderboard components with data hooks, and the toaster moved to its own entry point so apps that never toast skip it ([#211](https://github.com/iamharryliu/vigilant-broccoli/pull/211), [#197](https://github.com/iamharryliu/vigilant-broccoli/pull/197)).

### llm-service

- Caps how many outputs one request can ask for, and reuses SDK clients per provider ([#115](https://github.com/iamharryliu/vigilant-broccoli/pull/115), [#215](https://github.com/iamharryliu/vigilant-broccoli/pull/215)).

### agent-sandbox

- New sandbox that resolves TODO items autonomously in parallel, authenticated with short-lived GitHub App tokens ([#117](https://github.com/iamharryliu/vigilant-broccoli/pull/117), [#119](https://github.com/iamharryliu/vigilant-broccoli/pull/119)).

### dotfiles

- Neovim works as a full editor with LSP, Treesitter, completion and formatting, and Neovide remembers its window size ([#243](https://github.com/iamharryliu/vigilant-broccoli/pull/243), [#239](https://github.com/iamharryliu/vigilant-broccoli/pull/239)).
- Weekly cleanup also prunes Docker volumes and build cache ([#171](https://github.com/iamharryliu/vigilant-broccoli/pull/171)).

</details>

<details>
<summary>June 2026</summary>

### personal-website

- The frontend moved from Angular to React ([#67](https://github.com/iamharryliu/vigilant-broccoli/pull/67)).

### findme

- New FindMe app for sharing a live location, with help and a mobile layout.

### hearth

- The home management app launched as Hearth, with a synced whiteboard and a location service.

### vb-manager-next

- New Tailscale, Vercel and local services dashboards, a QR code tool, GitHub org roles and a synced notepad.
- Kanban board settings sync across machines, and language learning has a speed setting.
- A network monitor tracks connectivity.

### docs-md

- New Markdown editor and a fixed mobile layout.

### employee-handler

- Refreshed UI.

### office-presence

- Translated UI.

### upptime

- Public services are monitored by Upptime, with a status page.

</details>

<details>
<summary>May 2026</summary>

### vb-manager-next

- New mobile version, with sign-in moved from Better Auth to Supabase.
- The chatbot creates Google Tasks and calendar events from chat or a voice prompt, and can browse docs.
- New notifications, a help modal, GitHub deployment alerts and a GitHub Pages listing, with file storage through the new bucket service API.

### next-demo

- Home management gained household rules, a price tracker, a refreshed sidebar and a better Where Is tracker.

### react-lib

- Moved to shadcn components, with new sidebar, button list, icon button, dark mode toggle, user avatar and speech-to-text components.

### docs-md

- Deployed to GitHub Pages, with checklist previews and a cleaner mobile view.

### email-subscription-service

- New email subscription service.

### office-presence

- User settings.

### money-movement

- New `@vigilant-broccoli/money-movement` library.

</details>

<details>
<summary>April 2026</summary>

### vb-manager-next

- New Pomodoro timer, a Where Is tracker, a voice list generator and Google Tasks sorted by created date with bulk creation.
- AWS management, Grafana logging, and calendar events created from chat.
- Shared list UI gained an ellipsis menu, delete confirmations and list upload.

### next-demo

- New home management app on Better Auth and Supabase: homes with invited members and roles, a Where Is tracker with import and export, and a calendar.
- Leisure activities and resource management, tied into the calendar.

### office-presence

- Deploys as a Docker container.

### personal-website

- Updated contact form.

</details>

<details>
<summary>March 2026</summary>

### vb-manager-next

- Kanban boards with swimlanes, renaming and reordering, and Google Tasks that can be reordered and scroll in long lists.
- Quick links with keyboard navigation, a movable floating island, a notepad and better weather and calendar widgets.
- The chatbot lets you pick a model, takes speech input and knows the current date and time.
- Better GCP management and Wrangler login.

### cloud8skate

- FAQ, Playlists and the gallery are managed in Sanity CMS, with a refreshed UI.

### personal-website

- Refreshed UI with SEO improvements, in-app navigation instead of new tabs, and an updated résumé download.

### office-presence

- New office events feature ([#14](https://github.com/iamharryliu/vigilant-broccoli/pull/14)).

### local-infra

- Local Docker Compose stack with Resilio Sync, Immich, Postgres with Adminer, and Grafana ([#10](https://github.com/iamharryliu/vigilant-broccoli/pull/10)).

</details>

<details>
<summary>February 2026</summary>

### vb-manager-next

- New Jarvis chatbot with planning suggestions and a richer UI ([#5](https://github.com/iamharryliu/vigilant-broccoli/pull/5)).
- Keyboard shortcuts, an email modal, a text messaging demo and a floating island toolbar.
- The Wrangler page shows Pages domains, and the secret generator lets you pick a secret type.

### slack-bots

- New `@vigilant-broccoli/slack-workspace` and `@vigilant-broccoli/slack-bots` libraries for Slack automation ([#6](https://github.com/iamharryliu/vigilant-broccoli/pull/6), [#7](https://github.com/iamharryliu/vigilant-broccoli/pull/7)).

### vb-express

- Request logging.

### games

- New Godot game and a Valentine's Day game.

### common-js

- New metronome utility and Vercel library.

</details>

<details>
<summary>January 2026</summary>

### vb-manager-next

- The dashboard gained a clock, stopwatch, timer, alarm, calculator, a search dialog and a VS Code Paperwhite theme.
- New Cloudflare Wrangler dashboard, a secret generator and quick links that keep their state.

### vb-express

- New Express service with a secured `/llm` endpoint.

### dotfiles

- New `tmux-vb` workspace with a tmux and Neovide setup, Vault secret management and IAP SSH.

</details>

<details>
<summary>December 2025</summary>

### vb-manager-next

- New Next.js manager dashboard, replacing vb-manager, with calendars, a pastebin, conversions, LLM tools, DJ tools and Docker controls.
- Secret management backed by Vault, with a Vault backup script.
- File storage through a new bucket service.

### recipe-scraper

- New recipe scraper with language support.

### common-node

- New Stripe and bucket storage integrations, with a Stripe demo.

### containers

- Generic database Docker containers for local development.

</details>

<details>
<summary>November 2025</summary>

### rabbitmq-service

- Fixed CI deployment.

</details>

<details>
<summary>October 2025</summary>

### vb-manager

- The text and AI tools moved into the manager, and the GitHub manager gained more controls.

### stripe-demo

- New Stripe payments demo.

</details>

<details>
<summary>September 2025</summary>

### vb-manager

- Light and dark mode, weather links, and GitHub team create, update and delete, with the organization structure exportable as JSON.

### common-node

- New Slack interface and warnings for unset environment variables.

</details>

<details>
<summary>August 2025</summary>

### vb-manager

- First version of the manager app, showing GitHub Action statuses and starting GitHub team management.

### cloud8skate

- Responsive calendar view and site content updates.

### small-business

- New small business app with sign-in and S3 uploads.

### harryliu-dev

- Added an IMDb link.

</details>

<details>
<summary>July 2025</summary>

### vb-automations

- The résumé PDF is generated by a GitHub Action.

### calendar

- New calendar app with events and a timeline view.

### cloud8skate

- The calendar section embeds the Google Calendar.

### vb-manager

- New manager app, starting with a GitHub configuration list.

</details>

<details>
<summary>June 2025</summary>

### ui-tools

- New Next.js tools app with a JSON tools page, conversion forms, file upload and copy-to-clipboard text.
- New AI page backed by a shared LLM service, with saved prompts you can create, edit and delete, and image generation.

### react-lib

- New shared components, including a CRUD list that can render items as cards.

### github-iac

- GitHub repositories and settings are managed as infrastructure as code.

### automation

- A script downloads the résumé as a PDF.

</details>

<details>
<summary>April 2025</summary>

### google-service

- Improved Google service integration in the shared libraries.

</details>

<details>
<summary>March 2025</summary>

### cloud8skate

- Updated contact email.

</details>

<details>
<summary>February 2025</summary>

### employee-handler

- New app with a UI and simple auth for onboarding and offboarding employees, syncing accounts and sending email signatures.

### home-management

- New home management app, starting with vehicle details.

### cloud8skate

- New Rules page whose content comes from the CMS.

### libraries

- New shared `@vigilant-broccoli/common-js`, `common-node`, `common-browser` and `react-lib` libraries, with a RabbitMQ queue helper.

</details>

<details>
<summary>January 2025</summary>

### personal-website

- Dark mode, and an updated résumé.

### demos

- New Go, RabbitMQ (deployed on Fly.io) and WebSocket demos.

</details>

<details>
<summary>December 2024</summary>

### dotfiles

- Ongoing dotfiles and alias updates.

</details>

<details>
<summary>November 2024</summary>

### cloud8skate

- Improved image gallery.

### swift-demo

- New Swift demo app.

</details>

<details>
<summary>October 2024</summary>

### harryliu-dev

- The personal website moved from harryliu.design to harryliu.dev, along with vibecheck and the Markdown notes.

### new-tab-dashboard

- New browser new-tab dashboard app.

### cloud8skate

- Refreshed home page.

### cms-flask

- Better image handling, with the storage bucket configurable per deployment.

### dotnet-demo

- Deploys to Fly.io.

</details>

<details>
<summary>September 2024</summary>

### todo-lib

- New npm library shared by the demo todo apps, with a matching .NET todo API.

### common-lib

- New shared common library and simple logger.

### react-demo

- App-wide error handling.

### angular-lib

- Scroll to anchor links.

### vibecheck-lite

- Smaller cities file for faster loading.

</details>

<details>
<summary>August 2024</summary>

### grind-75

- Reviewed the Grind 75 list in Python and TypeScript, with new TypeScript solutions for trees, linked lists, graphs and intervals, and Go test cases.

### demo-apps

- New todo app built three ways: React with an Express API, and a Vue app with routing and a store, each supporting create, update and delete.

### harryliu-design

- docs-md appears in the navbar.

### dj-scripts

- DJ scripts pull playlists through the Spotify API, log run time and clean up old directories.

</details>

<details>
<summary>July 2024</summary>

### harryliu-design

- New job hunt mode, and Markdown pages print cleanly.

### docs-md

- Folders are sorted, file selection no longer flickers, and you can return to the index file.

### grind-75

- Choose a solution language, and the file tree stays expanded on refresh.

### cms-flask

- Admins can add, update and delete users, manage per-app privileges and edit app settings.

### react-demo

- New Todo and Hooks pages, a not-found page and a collapsing navbar.

### setup

- The macOS install script configures the Dock and other system settings, skips existing symlinks and installs Nx globally.

</details>

<details>
<summary>June 2024</summary>

### grind-75

- Solutions now include TypeScript and Go alongside Python, with Jest tests.

### cms-flask

- User privileges, a logout button and fixed redirects.

### cloud8skate

- Updated title, meta tags, navigation and More section.

### toronto-alerts

- Subscribers can update an existing subscription, and the daily and weather emails were fixed.

### angular-lib

- New loading button, and the navbar fades on scroll.

### docs-md

- The file explorer expands the folder of the current path.

### vibecheck-flask

- Moved into the repository.

</details>

<details>
<summary>May 2024</summary>

### toronto-alerts

- New daily weather email alert, and the subscription form is protected against SQL injection.
- The TTC line scraper reports service changes more reliably.

### cloud8skate

- Rebuilt site with a navbar, Markdown home page content, contact, FAQ, More Info and Playlists pages, an event calendar, an image gallery and Google Analytics.
- Gallery images and page content come from the new CMS.

### cms-flask

- New Flask CMS for uploading image albums, browsing and deleting them, and editing page content, starting with Cloud 8.

### harryliu-design

- New Contact and Career pages, with contact form CORS fixed for other sites that share the API.

### angular-lib

- Shared navbar, link and image gallery components moved to signals.

### react-demo

- Examples for context, custom hooks, refs and reducers.

</details>

<details>
<summary>April 2024</summary>

### toronto-alerts

- Renamed from gta-update-alert, with a refreshed UI, districts sorted by name and Ko-fi donation links.
- New TTC service alerts and notices alongside police and fire alerts, with email verification for subscribers.
- Email alerts run from a cron job on the Fly deployment instead of GitHub Actions.
- New dashboard with weather, police and fire data, quick links and a More page.

### personal-website

- New coding blog posts, including a series on styling libraries, and Ko-fi donation links.

### cloud8skate

- New site for the Cloud 8 skate community.

### secrets-manager

- New secrets manager service deployed on Fly.io.

### repo

- A script backs the repository up to Google Drive.

</details>

<details>
<summary>March 2024</summary>

### gta-update-alert

- New Toronto police and fire update alerts: a scheduled GitHub Action scrapes recent incidents and emails subscribers, who sign up and unsubscribe through a Flask app.
- Alerts can be filtered by district and keywords, and arrive near live.

### personal-website

- New blog with posts in the navbar and a subscribe form, plus a blog directory.
- Projects page lists Toronto alerts and other projects, and the résumé and link tree sit in the header.
- Site analytics added, and the mobile navbar closes after navigation.

### dj-music

- Scripts download Spotify playlists into a DJ library.

</details>

<details>
<summary>February 2024</summary>

### harryliu-design

- The personal website lists projects, including Grind 75, in the navbar and Projects page, with an updated About page.
- New Markdown library renders Markdown notes as pages on the site.

### node-tools

- New text message service alongside email, a cron job service and warnings for missing environment variables.

### app-monitor-api

- Site monitoring moved from a script into an API endpoint.

### dotfiles

- Aliases for Fly.io, Cloudflare, Postgres, AWS and Nx.

### demos

- New Spring Boot and .NET demo apps.

### ci

- A GitHub Actions workflow runs end-to-end tests for affected Nx projects.

</details>

<details>
<summary>January 2024</summary>

### personal-website

- Upgraded to Angular 17 and dropped ngx-translate.
- New Projects page and navbar update; the personal website moved into an Nx monorepo with Cypress end-to-end tests.
- New admin route that shows the status of monitored apps.

### repeat-timer

- New repeat timer app, first on the personal site and then as its own project.

### app-monitor-api

- New API that checks monitored sites, used by the admin page.

### nx-workspace

- New Nx workspace with an Angular UI, an Express API and shared node-tools libraries.

### dotfiles

- `install.sh` sets up a new macOS machine, with zsh autosuggestions, git config and aliases for git branches and killing ports.

</details>

<details>
<summary>December 2023</summary>

### personal-website

- New Services page and a link-tree link, with loading spinners and response messages on subscription forms.

### vibecheck-flask

- New Flask API with users, bcrypt-hashed passwords, Flask-Login sessions and follow/unfollow, plus a small React client to exercise it.

### dotfiles

- First dotfiles and shell scripts for setting up a machine.

### demos

- New Django and Flask demo apps, and Python unit tests for the Grind 75 problems.

</details>

<details>
<summary>November 2023</summary>

### personal-website

- Newsletter sign-ups are confirmed by a verification email, with addresses stored encrypted.
- Added a résumé, a link tree page and a return-to-top button.
- Fixed language flicker and request race conditions on first load, and errors now surface through a shared error interceptor.

### vibecheck-lite

- Subscribe to daily vibecheck-lite emails, and unsubscribe from them, with a loading spinner while results load.

### react-demo

- New React demo app.

### graphql-demo

- New GraphQL demo with query and update mutation examples.

</details>

<details>
<summary>October 2023</summary>

### personal-website

- New Express backend, deployed to Fly.io with Docker, behind the site's contact form and newsletter.
- Visitors can send a message from the contact page, protected by reCAPTCHA so low-score submissions are rejected.
- Visitors can subscribe to an email newsletter from the site, and duplicate addresses are rejected.
- Redesigned home page, footer and contact page, with project cards linking out to each project.

### vibecheck-lite

- New app that suggests an outfit from your location's weather, using ChatGPT, with a card on the personal website.

### site-monitor

- New script that checks the personal website and emails the admin when it is down.

</details>

<details>
<summary>August 2023</summary>

### express-demo

- New demo Express server.

### repo

- Linting runs per project instead of only at the root.

</details>

<details>
<summary>July 2023</summary>

### personal-website

- First version of the personal website: an Angular 16 app with Tailwind, a navbar and Home, About and Contact pages.

### repo

- Repository created with ESLint, Prettier and a pre-commit hook that lints every commit.

</details>
