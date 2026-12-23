# TODO.md Pattern

Source of truth for the shape of the repo root `TODO.md`. `/local-create-pr-todo`, `infrastructure/agent-sandbox/create-todo-runner.sh`, `audit-todo-runner.sh`, `todo-rows.py`, and the `solve-todo*.sh` parsers all follow this file — change the format here first, then the consumers.

## Table of Contents

- [Structure](#structure)
- [Row Rules](#row-rules)
- [QA Rows](#qa-rows)
- [Follow-up Rows](#follow-up-rows)
- [Machine-Read Contract](#machine-read-contract)
- [Staleness](#staleness)

## Structure

- A title and one intro paragraph, then a single markdown table with the columns `ID | Type | Priority | Agent | Effort | Model | Brief | Description | Recommended Fix`. No `##` sections or Table of Contents: the dev-dashboard TODO view builds both from `Type`.
- Rows are grouped by `Type` in the order listed under Row Rules, then ordered by priority within a Type: `P1` (highest) → `P2` → `P3`, then `NA`.
- New `Type` values are only added when the user asks for one; add them to `TODO_TYPE_ORDER` in `projects/nx-workspace/apps/ui/local-manager-next/src/app/constants/todo.ts` too, or the dashboard lists them after the known ones.

## Row Rules

- **Bar for a row**: a row has to be worth a session of someone's time. A micro-optimization whose whole payoff is a few kB of bundle, a few forked processes per shell, or seconds on a manual operator command does not clear it, and neither does a warning with no demonstrated build, deploy, or runtime defect behind it — those are accepted, not deferred. Do not file a grab-bag row collecting several such nits under one id; each would be declined on its own, and bundling them only makes the row harder to decline. A real defect stays a row no matter how small the diff that fixes it.
- `ID`: a unique, bare 6-hex id (no link). Generate with `python3 -c "import random; print(format(random.randint(0, 0xffffff), '06x'))"` and confirm it does not already appear in the file.
- `Type`: one of `QA` (manual checks of what agentic solves shipped; see [QA Rows](#qa-rows)), `Security`, `Performance`, `Maintenance` (`cron-check-cloudflare-tunnels` keeps its fixed-id tunnel and Access service-token row up to date), `Chore` (operational upkeep with no code defect behind it; `cron-prune-orphaned-services` keeps its orphaned-services row up to date), `Refactor`, `Feature Enhancements`, `UI Cleanup`, `Not so serious`.
- `Priority`: `NA` for QA rows; `P1`/`P2`/`P3` for Security, Performance, Maintenance, Chore, Refactor, and UI Cleanup items; `NA` for Feature Enhancements and Not so serious items (nice-to-have or deliberately-accepted risk).
- `Agent`: who can carry the fix to done. `auto` when an agent can implement and verify it entirely in a PR; `assisted` when an agent can write the change but a person must finish it outside the PR (a local `pnpm tf:apply`, secret rotation, npm publish, console setting); `human` when the work is mostly hands-on (hardware, third-party account setup) and an agent can at most update docs afterwards.
- `Effort`: `S` (one file or config block, under an hour), `M` (several files or one service, about a session), `L` (spans services or needs ordered increments).
- `Model`: the Claude model "Run agentic solve" dispatches `manual-agentic-pr-create` with. `haiku` for a mechanical edit that copies an existing pattern; `sonnet` (default) for ordinary implementation; `opus` for security-sensitive design, subtle correctness (SSRF guards, auth, IAM), or `L` work that needs judgment across services; `NA` when `Agent` is `human`.
- `Brief`: two or three plain sentences summarizing the problem and the fix, without file paths; the read-only dev-dashboard TODO view shows only this, so it must stand alone. Keep it in sync whenever Description or Recommended Fix changes.
- `Description`: current state with concrete file references and why it matters. Cite a repo-relative path plus a short quoted snippet or symbol name (e.g. `projects/nx-workspace/apps/api/email-subscription-service/src/main.ts` — the `createClient(` call with `SUPABASE_URL`), never a line number or line range, because those shift on almost every edit while a quote can be verified with grep. Keep quotes to one line or a distinctive identifier to limit drift. Not so serious items migrated from an accepted-risk finding are prefixed `[security · non-risk]` / `[performance · non-risk]`.
- `Recommended Fix`: the desired end state and remediation, naming an existing repo pattern to follow when one exists. Multi-step fixes are written `1. …<br>2. …<br>3. …` (a table cell cannot hold a real newline) and include the reference-update/cleanup steps (docs, workflows, links, status checks) so nothing dangles.
- Escape a literal `|` inside a cell as `\|` and keep the whole row on one physical line. Rows are stored unpadded (`| a | b |`, separator cells `---`) in commits and the working tree ([Markdown table compaction](./code-quality-tools.md)), so editing a row changes only that line instead of re-padding the table and colliding with parallel agent PRs.

## QA Rows

`QA` rows are the manual-check backlog for what agents shipped: a person tries each check, then deletes the row (dashboard **Delete** or by hand). They are not work for an agent.

- **Who writes them**: the solving agent, inside its own PR, for behavior-changing solves only: an `agentic-pr-create` or `agentic-pr-update` (`change`) run, or a local `local-create-pr`/`local-update-pr` session, whose change has behavior a person can check (any commit type except `docs` and `chore`). That covers apps and libs (`projects/nx-workspace/apps|libs`), infrastructure-hosted services and tooling (e.g. `infrastructure/code-server/web-terminal`, `infrastructure/agent-sandbox`, Ansible), GitHub Actions workflows and the scripts they run, and `setup/dotfiles` shell changes. Docs-only and TODO-only changes, `fix-ci`, `resolve-conflicts`, and every audit or maintenance run (`agentic-pr-create-*-audit`, prune, readmes, `agentic-pr-create-todo`) add none.
- **Skip trivial checks**: a row is worth a person's time only when verifying needs setup or judgment: an apply, deploy or workflow dispatch, a real device, credentials or an account, or a multi-step flow. Write none for a check that is one click or keypress in the UI the PR's own screenshots or tests already cover, a rename, icon or spacing tweak, a repeat of the same check across consumers of a shared component (name the shared component and one representative consumer instead), or anything the PR's CI already proves. When every check of a PR is trivial, add no row.
- **One row per project**: the commit scope (e.g. `hearth`, `web-terminal`, `agent-sandbox`, `dotfiles`); for a workflow change, the workflow file's name without `.yml` (e.g. `cron-agentic-pr-update`). Workflow checks say how to exercise it: a manual dispatch with the inputs to use, or which scheduled run's summary or logs to read and what to expect. When a QA row for that project already exists, fold into it: append the new checks and PR link, and update its Brief. Otherwise add a row with a fresh ID at the top of the table. A change spanning several projects writes or folds one row per project.
- **Cells**: `Type` `QA`, `Priority` `NA`, `Agent` `human`, `Effort` `S` (`M` once the checks take about a session), `Model` `NA`.
  - `Brief`: starts with `<project>:` and says in one or two sentences what to try and which PRs it covers.
  - `Description`: one `<br>`-separated entry per PR, `PR: <url> — <what changed, with the entry point to open (page, route, command)>`.
  - `Recommended Fix`: numbered checks continuing the row's numbering, `1. <action and expected result> (PR: <url>)<br>2. …`.
- **PR link placeholder**: a create run does not know its PR number while editing, so it writes the literal `PR: pending` wherever the link goes. After `gh pr create`, the runner (`pr_publish` in `infrastructure/agent-sandbox/publish-pr.sh`) or the local `ship-pr` session replaces it, on the rows this PR added or changed only, with `PR: <PR URL>` and pushes a follow-up commit. An update run already knows its PR and writes the URL directly; the update runner still fills a stray placeholder before committing.
- **Removal**: a person or an agent may remove, correct or fold QA checks and rows, and the TODO audit verifies them like any other row. A QA row is resolved only when the audit can positively confirm the check no longer applies (its feature was removed or replaced), never merely because the code it checks exists.
- **Parallel PRs** folding into the same row conflict on that one line. Conflict resolution keeps both sides' checks and links; open PRs are handled by the scheduled `resolve-conflicts` maintenance ([agentic-pr-maintenance.md](./ci/agentic-pr-maintenance.md)).

## Follow-up Rows

In `agentic-pr-create` and `agentic-pr-update` (`change`) runs the agent writes only `QA` rows; the runner owns every other row. Work a PR deliberately leaves out becomes a row through the `follow_up_todos` metadata array instead, which the runner writes (`pr_apply_follow_up_todos` in `infrastructure/agent-sandbox/publish-pr.sh`, via `todo-rows.py`).

- **Entry**: an object with `type`, `priority`, `agent`, `effort`, `model` (optional: `sonnet`, or `NA` for `human`), `brief`, `description` and `recommended_fix`, valued per [Row Rules](#row-rules). Multi-line text becomes `<br>` and `|` is escaped.
- **Validation**: a `QA` or unknown type, a priority or other value the Row Rules do not allow for it, empty text, or a description matching an existing row (case and whitespace ignored) skips that entry with a warning in the run log, run summary and PR Concerns; the rest of the run still publishes.
- **Placement**: a fresh 6-hex id not present in the file, inserted after the last row of the same Type and priority rank, so the table keeps its [Structure](#structure) order. A create run adds them only when it has changes beyond `TODO.md`, and never on a `Remove TODO.md row <id>` request.
- **Stray edits**: any other `TODO.md` line the agent adds, edits or removes is restored from the base before publishing and listed in the same warning; the agent's `QA` rows and the runner's removal of `todo_ids` rows stand. A local `local-create-pr` or `local-update-pr` session edits `TODO.md` directly instead.

## Machine-Read Contract

`infrastructure/agent-sandbox/solve-todo.sh` and `solve-todo-runner.sh` locate, extract, and remove an item by matching `^| <id> |` at the start of its row (`<br>` is expanded to newlines and `\|` unescaped on extraction). Keep the id in the leading cell and the row on one line, or `pnpm agentic-pr-create <id>` cannot find it.

`solve-todo-runner.sh` and `update-pr-runner.sh` (`change`) keep the agent's `QA` row edits, add its [follow-up rows](#follow-up-rows) and restore every other TODO.md line it changed (`pr_restore_todo_edits` in `publish-pr.sh`); resolved rows are still removed by the runner from `todo_ids`. Apart from a `Remove TODO.md row <id>` request, a create run whose only change is TODO.md publishes nothing.

`audit-todo-runner.sh` diffs the same `^| <id> |` match before and after its run and aborts rather than committing if an id vanished without being reported resolved or if one was added or renumbered. An id is a permanent handle: correct a row in place, never reissue it.

## Staleness

Rows describe the tree at the moment they were written, so they rot as the code moves — a renamed file, a quoted snippet or symbol that was renamed or reworded, a count that grew, a claim whose scope narrowed. `pnpm agentic-pr-create-todo-audit` (weekly via `cron-agentic-pr-create-todo-audit`) re-verifies rows against the current tree and opens a PR that deletes the resolved ones and corrects the drifted ones. It never adds rows; a new problem found while auditing belongs to `/agentic-pr-create-todo`.

When correcting a row by hand, the same rule applies: a cited file that is missing is usually evidence the code moved, not that the problem is fixed — search by basename and symbol before deleting a row. Note that `projects/nx-workspace/apps/ui/context-md/public/notes/` holds a build-time copy of `TODO.md`; it is gitignored and regenerated, so never edit it.
