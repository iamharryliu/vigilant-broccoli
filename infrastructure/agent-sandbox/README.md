# Agent Sandbox

Dockerised Node.js sandbox that runs an autonomous Claude Code or Codex agent behind a locked-down egress firewall.

## Table of Contents

- [Shell and toolchain](#shell-and-toolchain)
- [Local Ollama agent](#local-ollama-agent)
- [Running on the code-server VM](#running-on-the-code-server-vm)
- [Running in CI](#running-in-ci)
- [Publishing a pull request](#publishing-a-pull-request)
- [Metadata file](#metadata-file)
- [PR screenshots](#pr-screenshots)
- [Ending without changes](#ending-without-changes)
- [Auditing the backlog](#auditing-the-backlog)
- [Auditing code comments](#auditing-code-comments)
- [Auditing notes for typos](#auditing-notes-for-typos)
- [Pruning dead code and stale docs](#pruning-dead-code-and-stale-docs)
- [Refreshing READMEs](#refreshing-readmes)
- [Auditing the inventories](#auditing-the-inventories)
- [Auditing documentation accuracy](#auditing-documentation-accuracy)
- [Auditing free-tier documentation](#auditing-free-tier-documentation)
- [Auditing agent context](#auditing-agent-context)
- [Auditing the public URL registry](#auditing-the-public-url-registry)
- [Stack](#stack)

## Shell and toolchain

Step-by-step attended coding and how the sandbox relates to the local Docker services: [local-dev-sandbox-workflow.md](./docs/features/local-dev-sandbox-workflow.md).

- Start the container with `pnpm agentic:dev-sandbox:up`, then open a CLI with one of:
  - `pnpm agentic:dev-sandbox:claude:auto`: Claude auto permission mode.
  - `pnpm agentic:dev-sandbox:codex:auto`: Codex workspace-write sandbox with on-request approvals and [Auto-review](https://developers.openai.com/codex/concepts/sandboxing/auto-review).
  - `pnpm agentic:dev-sandbox:claude:yolo`: Claude with permission checks bypassed.
  - `pnpm agentic:dev-sandbox:codex:yolo`: Codex with approvals and its sandbox disabled.
- `pnpm agentic:dev-sandbox:shell` opens Bash directly. Interactive shell and CLI launchers treat status 130 (Ctrl-C, including a subsequent bare `exit` in Bash) as a normal exit so pnpm does not print a lifecycle error. Other failure statuses are preserved, and Docker CLI hints are disabled for these launchers.
- Each command creates or reattaches its own `<agent>-<mode>` tmux session in the sandbox checkout. CLI arguments apply when creating the session; Claude defaults to Sonnet and accepts `--model <model>` overrides. Existing `cli` and `codexyolo` sessions are left running; the new commands use separate sessions.
- Container dev-server port 3000 is published on the Mac loopback as `127.0.0.1:3000`, so stop any host app on 3000 (e.g. `mobile-manager-next`) before starting the sandbox, or `up` fails with a port conflict. Ports 4200 and 8080 are published as `14200` and `18080`, so they never collide with host dev servers. Open `http://localhost:3000` for an app listening on 3000 inside the sandbox; bind the app to `0.0.0.0` in the container.

- The image installs `zsh` from apt and a pinned `mise` (`MISE_VERSION` build arg in the Dockerfile) at `/usr/local/bin/mise`. Both are fetched at build time, outside the egress firewall.
- The image also bakes in Playwright's headless Chromium shell (`PLAYWRIGHT_VERSION` build arg, default matching the workspace lockfile) under `~agent/.cache/ms-playwright`, because the `resume-pdf-fit` pre-commit hook renders the resume PDF and the egress firewall blocks a runtime browser download. Bump the arg with the root `playwright` dependency.
- `agent` keeps bash as its login shell because the runners and entrypoint are bash scripts. The entrypoint runs `setup/linux/install.sh -y`, which hooks `setup/dotfiles/bash/.rc.bash` into `~/.bashrc` and `setup/dotfiles/zsh/.rc.linux.zsh` into `~/.zshrc`; both activate mise. Run `zsh` for an interactive zsh session with the repo aliases.
- Tool versions come from the root `mise.toml`. Run `mise install` in the checkout to fetch them; the default allowlist covers the hosts these tools download from: `mise.jdx.dev` and `mise-versions.jdx.dev` (version metadata), `releases.hashicorp.com` (Terraform, Packer), `nodejs.org` (Node) and the GitHub release asset hosts `objects.githubusercontent.com` and `release-assets.githubusercontent.com` (standalone Python). A newly pinned tool that downloads elsewhere needs its host added via `SANDBOX_ALLOWED_DOMAINS`, or run with the firewall off.
- `registry.terraform.io` is deliberately not allowlisted, and Vault, live VMs and Cloudflare Access are unreachable too, so `terraform init`, `validate` and `plan` cannot run in the sandbox. Every runner prompt says so through `SANDBOX_NETWORK_RULE` in `sandbox-rules.sh`: agents run `terraform fmt` (also a pre-commit hook) and leave validation to `ci-pr-check`'s `terraform-validate` job.

## Local Ollama agent

- Select local inference with `pnpm agentic-pr-create --agent ollama --prompt "<task>"` or `pnpm agentic-pr-create --local <TODO_ID...>`.
- The default is `qwen3-coder:30b`, Ollama's approximately 19 GB quantized coding model. It is a starting choice for an M3 MacBook Pro with 36 GB unified memory; actual memory use includes context, macOS and Docker. Run one solve at a time, close memory-heavy apps and inspect `ollama ps` and Activity Monitor for GPU offloading or swap. See the [model](https://ollama.com/library/qwen3-coder) and [context guidance](https://docs.ollama.com/context-length).
- Install Ollama on the Mac, then run `ollama pull qwen3-coder:30b`. Run inference natively for Metal acceleration; Docker runs the coding tools only. Quit the Ollama app (or `brew services stop ollama`) before starting the server manually to avoid a port conflict:
  ```bash
  OLLAMA_CONTEXT_LENGTH=65536 OLLAMA_NUM_PARALLEL=1 OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 ollama serve
  ```
- Keep Ollama on its default `127.0.0.1` listener: Docker Desktop on macOS reaches it through its built-in `host.docker.internal`, and the LAN cannot. On Linux the adapter adds `--add-host host.docker.internal:host-gateway`, which only a non-loopback listener answers, so there set `OLLAMA_HOST=0.0.0.0:11434`; that exposes Ollama to the LAN, so restrict port 11434 with the host firewall (Ollama's API has no authentication). The sandbox keeps its egress firewall enabled and allows the host Ollama port.
- Ollama uses the image's existing Claude Code tool harness through its [Anthropic-compatible API](https://docs.ollama.com/integrations/claude-code). Model inference is free and self hosted; no Claude subscription or model API credentials are needed. Local mode rejects cloud tags and cloud-backed models, strips model-provider credentials and disables the harness's nonessential traffic and hosted web tools. GitHub and package registries remain available for checkout and tooling; this is not an offline sandbox.
- Preview runs do not fetch Vault credentials, commit, push or open PRs. Each run clones fresh remote main into a separate checkout under the printed `/tmp/vb-local-solve.*` directory, retaining code, `.git/solve-meta.json` and `run.log` after success or failure. Your current checkout and uncommitted edits are not inputs. Review with `git -C <printed-checkout> diff`; preview runs implement the one change and record nothing else.
- `--agent ollama --publish` explicitly enables the existing GitHub PR pipeline, using an exported `GH_TOKEN` or the existing Vault GitHub credentials. It still uses only the local model. TODO jobs run sequentially in both modes to limit inference memory pressure.
- Override the model with `--ollama-model <local-tag>` or `OLLAMA_MODEL`; override the host port with `OLLAMA_BASE_URL=http://host.docker.internal:<port>`. The model must already be pulled and support tools. The adapter rebuilds the Docker image and checks model availability before every batch. `--local` is shorthand for `--agent ollama`; Actions retains its existing hosted agent choices.

## Running on the code-server VM

- `pnpm agentic-pr-update --vm [--agent codex] [--codex-model <m>] [--codex-signed-in] [--operation change|fix-ci|resolve-conflicts] [--with-ci-logs] <pr> ["<instruction>"]` updates the PR's existing branch using the same SSH, Vault/GitHub App token delivery, signed-in Codex handling and detached session adapter as create. Codex flags require `--vm --agent codex`; local Docker updates remain Claude-only. `change` requires an instruction, `fix-ci` accepts extra guidance and implies CI logs, and `resolve-conflicts` accepts no instruction. `/remote-update-pr-codex [pr] [instruction]` researches locally and reports the run name and log without waiting.
- VM updates stream the local `update-pr-runner.sh` and VM provider helper outside the worktree, preserving them across the runner's checkout of the existing PR branch. Canonical skills and other helpers come from fresh `origin/main` before PR checkout. Temporary helpers and CI logs live in each run directory; a per-PR lock rejects concurrent VM updates to the same branch. Successful updates remove the worktree, retaining the PR's local branch; failures retain the worktree and log for inspection.

- `pnpm agentic-pr-create --vm <id...>` or `--vm --prompt "<task>"` runs the solve in the code-server container on the OCI VM instead of a local Docker sandbox, so the Mac can sleep or disconnect while it runs. Claude by default; `--agent codex [--codex-model <m>]` runs Codex instead, with either a Vault access token or the login made on the VM (below). `--model` still applies to Claude, and `--local`/`--agent ollama` are rejected.
- `solve-vm.sh` loads the GitHub App credentials from Vault, delivers a fresh 1-hour installation token to the VM (the same file `cron-refresh-code-server-github-token` writes), then streams `solve-vm-session.sh` into the container over `pnpm code-server:ssh`'s SSH path. For `--agent codex` the Vault `AGENT_CODEX_ACCESS_TOKEN` is prepended to that same SSH stdin, so it is never in argv, Terraform state or cloud-init (unlike `CLAUDE_CODE_OAUTH_TOKEN`, which is baked in, so a Codex token rotation needs no VM replace). `solve-vm-session.sh` hands it to each run through a `0600` file in the run directory that `run_solve` deletes before the runner starts; the runner then logs Codex into a throwaway home outside `/tmp` and unsets the variable, so the agent cannot read it. Every request gets its own worktree of `/config/vigilant-broccoli` off fresh `origin/main` and a detached tmux session running `solve-todo-runner.sh`, which publishes PRs exactly as the sandbox does.
- Signed-in Codex: when Vault has no `AGENT_CODEX_ACCESS_TOKEN`, or with `--vm --agent codex --codex-signed-in`, solves use the Codex login in the container's `/config/.codex` instead (the runner's `CODEX_SIGNED_IN=1` mode: no throwaway home, no token delivery). Sign in once from the VM: open the web terminal at `shell.vigilant-broccoli.app` (or `pnpm code-server:ssh`) and run `codex login --device-auth`, whose device-code flow works headless. `solve-vm.sh` checks for `/config/.codex/auth.json` before launching and fails with that instruction if neither a token nor a login exists. A Vault token still wins unless `--codex-signed-in` is passed, so token mode is unchanged. Tradeoffs: the login expires and needs a fresh `codex login` when it does; the agent runs as the same user and can read `auth.json`, unlike the throwaway-home token mode; and the VM has no egress firewall. `/config` is the `code_server_config` Docker volume, so the login survives the 15-minute image-update recreate but not a VM replace (`code-server:replace`/`reset`), after which sign in again.
- Concurrent runs are isolated by worktree, run directory and tmux session; fetches are serialized with `flock`. All runs share one token file, so each launch extends earlier runs, but a run still has to push within an hour of the latest launch. The VM's 2 OCPUs and 14 GB, shared with code-server, are the practical limit: about two or three solves at once.
- Logs live in `/config/agentic-runs/<run>/run.log` (ending with `RUN_EXIT::<status>`); in the code-server terminal, `tmux ls` lists running solves and `tmux attach -t <run>` follows one. A successful run removes its worktree and local `agent/*` branches; a failed one keeps the worktree for inspection.
- Unlike the Docker sandbox there is no egress firewall: the agent runs as the container's `abc` user, alongside the code-server password and Claude token in its environment (the Codex token is not left there), so the runner's default auto permission mode (see [Running in CI](#running-in-ci)) is the main guard. Create runner and skill updates take effect from `main`, since create worktrees check out `origin/main`; updates stream their runner from the invoking checkout and load canonical skills from fresh `origin/main` before checking out the PR. Codex is in the VM image only after `deploy-code-server-image` publishes it and the 15-minute `code-server-update.timer` recreates the container.

## Running in CI

Plan- and Develop-phase agents, backlog auditing, documentation and context auditing and pruning load their task instructions from the canonical `setup/dotfiles/agent-skills/<name>/SKILL.md` files (`local-create-pr-todo-audit`, `local-create-pr-audit`, `local-create-pr-context-audit`, `local-create-pr-comment-audit`, `local-create-pr-free-tier-audit`, `local-create-pr-inventory-audit`, `local-create-pr-prune`, `local-create-pr-url-audit`, `update-readmes` (run by `agentic-pr-create-readmes`), `local-create-pr-todo`, `local-create-pr`, `local-update-pr`, `local-update-pr-fix-ci`, `local-update-pr-resolve-conflicts`) used by local agent sessions. The runners add sandbox execution rules and PR metadata requirements; they own branching, validation, commits, pushes and PR creation. Editing a shared skill updates both execution paths. The Actions, Docker Sandbox and Local entry points of one operation share one task contract; the differences that are intentional (Actions' prompt-only create input versus local per-id batching, Claude-only operations, hosted summaries and email) are listed in [entry-point parity](../../docs/agent-support.md#entry-point-parity).

Unattended Claude runs (`agentic-pr-create` solves and every create, update, audit, prune and README runner) use auto permission mode (`--permission-mode auto`): a classifier approves routine edits and checks and blocks risky actions such as exfiltration, credential reads or running downloaded code. Headless runs have nobody to approve a blocked action, so the agent must work around it, and repeated blocks can end the run early. Export `SOLVE_PERMISSION_MODE=bypass` before a Docker sandbox run to restore `--dangerously-skip-permissions`; each wrapper forwards the variable into the container. Ollama solves always bypass, since the classifier needs an Anthropic model.

`pnpm agentic-pr-create <ID...>` runs `solve-todo.sh` locally. The same solve runs in GitHub Actions via the
`manual-agentic-pr-create` workflow (`workflow_dispatch`) — it builds and runs this container on the `ubuntu-24.04`
runner, so no local machine is needed. `solve-todo.sh` is shared verbatim: when the workflow supplies the selected
agent credential (`CLAUDE_CODE_OAUTH_TOKEN` for Claude, `AGENT_CODEX_ACCESS_TOKEN` for Codex) plus the GitHub App credentials
from Vault, the script skips the local Vault-over-SSH load and mints the installation token itself.

- Dispatch: `gh workflow run manual-agentic-pr-create.yml -f prompt="<task>"`, with optional `-f agent=claude|codex`,
  `-f model=` for Claude, `-f codex_model=` for Codex, and `-f firewall=off`. The workflow has no separate TODO id input:
  mention ids in the prompt (`-f prompt="solve a1b2c3"`) and the agent resolves those `TODO.md` rows and the runner removes the ones it fully resolved
  once done. Use `pnpm agentic-pr-create <id...>` locally to solve several ids as parallel runs, one per id (each publishes one PR).
- From a Claude Code or Codex session, `/gh-create-pr [request]` researches the request locally, asks any blocking questions, then dispatches the workflow with a self-contained prompt (after your confirmation when it asked). `/local-docker-create-pr-claude [request]` and `/local-docker-create-pr-codex [request]` do the same research but start a background `pnpm agentic-pr-create --prompt` solve (`--agent codex` for Codex) instead. `/remote-create-pr-codex [request]` does the same research but runs `pnpm agentic-pr-create --vm --agent codex --prompt` on the code-server VM.
- Smoke test: dispatch `manual-agentic-pr-create-smoke` (`gh workflow run manual-agentic-pr-create-smoke.yml`) to run the whole
  pipeline against a canned one-line prompt and check the notification email. Pass `-f agent=codex` to smoke-test the
  Codex path. It opens a disposable PR; close it after.
- Notification: the workflow emails the outcome with each PR's title, summary, link and full diff, rendered as a
  GitHub-style patch. The runner prints one record per PR
  (`PR_TITLE::`, `PR_URL::`, `PR_STATE::`, `PR_FILES::`, `PR_SUMMARY_*` and `PR_DIFF_BEGIN`/`PR_DIFF_END`),
  `solve-todo.sh` collects them into a JSON Lines file, and `.github/scripts/agentic-solve-email.mjs` renders and sends it.

Codex uses a dedicated ChatGPT/Codex access token, not the app's `OPENAI_API_KEY`:

1. In ChatGPT workspace settings, create a dedicated Codex service account for agentic CI, or create a personal Codex
   access token if the workspace policy allows that instead.
2. Create an access token with the Codex/local-access scope and the shortest practical expiration.
3. Put that service account or user in the workspace groups/roles whose Codex usage limits you want the agent to follow.
   Platform API keys use separate API billing; use this access-token path when you want ChatGPT/Codex limits.
4. Store the full token in Vault:

   ```sh
   vault kv patch ${VAULT_KV_PATH:-kv/data/secrets} AGENT_CODEX_ACCESS_TOKEN='...'
   ```

Use this ChatGPT-managed Codex auth only for private/trusted workflows; do not use it for public or open-source
GitHub-hosted workflows.

The egress firewall allows `api.openai.com`, `auth.openai.com` and `chatgpt.com` for this path. `chatgpt.com` sits
behind a CDN and `init-firewall.sh` resolves the allowlist into an ipset once at container start, so a long solve can
outlive the addresses it captured; if a Codex run dies mid-way on network errors, retry with `-f firewall=off`.

Locally, `pnpm agentic-pr-create --agent codex` skips the access token and instead runs in the running dev sandbox (`pnpm agentic:dev-sandbox:up`) with the Codex login you made there (`pnpm agentic:dev-sandbox:codex:auto`, OTP sign-in); sessions are not ephemeral. Each run uses a throwaway clone of origin inside the container, so the interactive checkout is untouched, and each run keeps its own metadata files, so separate commands and several TODO ids can run in parallel. The command detaches after its preflight checks and prints a `tail -f` log path; pass `--foreground` to stay attached. The current runner scripts are streamed into the container per run, so no image rebuild is needed. Actions still uses the Vault access token in a fresh container. The agent can read `~/.codex/auth.json` here, as in any dev sandbox session.

`codex exec` has no tool deny-list equivalent to Claude's `--disallowedTools`, so the Codex branch of
`solve-todo-runner.sh` runs it with `GH_TOKEN`/`GITHUB_TOKEN` stripped from the environment. Branching, committing,
pushing and opening the PR stay with the runner for both agents.

`pnpm agentic-pr-update --with-ci-logs <pr> "<instruction>"` makes `update-pr-runner.sh` collect `gh pr checks` and the failed-step logs (`gh run view --log-failed`) of the branch's recent failing runs, add them to the prompt within a 20 KB budget split across the failing runs (an over-budget run keeps the first third and the rest from its end). The agent cannot run `gh` itself, so this is how it sees why CI failed. Checks still running are waited on for up to 10 minutes (`CI_WAIT_SECONDS`) first. `manual-agentic-pr-update` exposes this as the `with_ci_logs` input. Without it, a `change` run still lists the PR's failing, cancelled and pending check names in the prompt (no logs), so the agent reports a branch that already fails CI instead of building on it silently.

Every successful `pnpm agentic-pr-update` run (and `manual-agentic-pr-update`) makes `update-pr-runner.sh` run `gh pr ready` after the final push and metadata edits, or after a title-only fix, when the PR is still a draft; the agent cannot call `gh` itself. No-change runs do not, it does not wait for checks (CI runs once the PR is ready and branch protection still gates merge), and a `gh pr ready` failure is logged without failing the run.

`pnpm agentic-pr-update --operation fix-ci <pr> ["<instruction>"]` is also used by `manual-agentic-pr-update` with `operation=fix-ci`. It implies `--with-ci-logs`, uses a fixed CI-fix instruction with the optional instruction appended as extra guidance, and selects the shared CI-fix skill. A failing PR-title check (commitlint) is fixed through the optional `pr_title` metadata field, which the runner normalizes and applies with `gh pr edit --title`; a title-only fix exits successfully without a commit.

A `change` instruction can be TODO-only: naming a `TODO.md` row id and asking to drop it (a stale row, or one that was never checked off) is valid with no other file change. The agent declares the id in `todo_ids`, and the runner validates that the request names it and that the row exists, removes it and commits the removal. `agentic-pr-create` still requires real changes beyond `TODO.md`, except for a prompt matching `TODO_REMOVAL_REQUEST_RE` in `solve-todo-runner.sh` (`Remove TODO.md row <id>. Reason: <reason>`, sent by the dev-dashboard TODO view's Delete): that run must remove exactly the named row and change nothing else.

`pnpm agentic-pr-update --operation resolve-conflicts <pr>` is also used by `manual-agentic-pr-update` with `operation=resolve-conflicts`. It accepts no instruction, enables the merge of `origin/main`, and selects the shared conflict-resolution skill in the existing PR-update runner.

## Publishing a pull request

`pnpm agentic-pr-create` (and its `manual-agentic-pr-create` workflow) and `pnpm agentic-pr-update` (`manual-agentic-pr-update`)
always produce exactly one PR; nothing splits or stacks. A task too large for one PR is a no-change decision: the agent
writes `no_changes_reason`, the runner prints `RESULT::no-changes` ([task contract](../../docs/agent-support.md#task-contract)),
and a human or a `TODO.md` row re-scopes it.

`publish-pr.sh`, sourced by `solve-todo-runner.sh` (and by `update-pr-runner.sh` for its TODO helpers), holds the shared steps:

- validates the agent's `todo_ids` (6-hex ids that have a row and are named in the request) before publishing, and removes
  from `TODO.md` only those rows; restores any other line the agent changed outside
  [QA rows](../../docs/todo-pattern.md#qa-rows) and adds its `follow_up_todos` rows through `todo-rows.py`, warning
  instead of failing ([follow-up rows](../../docs/todo-pattern.md#follow-up-rows));
- commits, pushes and opens the PR with its title, summary, next steps, concerns, suggestions, screenshots and history row,
  then replaces the `PR: pending` placeholder on this PR's QA rows with the PR URL, and on its `CHANGELOG.md` bullets
  with the `[#N](url)` link, in a follow-up commit;
- when a create run fails, saves its partial work as a draft PR and prints a `RESULT::` marker saying what became of it. A
  failed update publishes nothing.

Git, pushes and PR creation stay in the runner with the credentials it already has; branches are only created and pushed,
never force-pushed. The container copies `solve-todo-runner.sh`, `publish-pr.sh`, `commit-subject.sh` and `no-changes.sh`
into the image, so rebuild it (`docker compose build`) after changing any of them when running locally. Every runner sources `commit-subject.sh` to capitalize commit messages and PR titles, end them with a period, strip trailing ellipses, lower-case the scope and reject types outside `COMMIT_TYPES` (a mirror of `type-enum` in `commitlint.config.mjs`) in favor of the run's fallback subject, so they pass the CI `commitlint` job without a workspace install in the sandbox.

## Metadata file

Agents write a JSON metadata file (`/tmp/solve-meta.json` and the per-operation `/tmp/*-meta.json`). Raw newlines or tabs inside string values, typically in the multi-line markdown fields, make `jq` fail. Right after the agent finishes, every runner calls `normalize_meta` from `no-changes.sh`: a file `jq` already parses is untouched, otherwise it is re-parsed with Python's non-strict `json.loads` and rewritten as valid JSON in place, and a file that still does not parse is left for the runner's own error or salvage path.

## PR screenshots

Screenshots are required only when the changed page or component is reachable and renderable without authentication. If authentication or unavailable dependencies (a missing backend or secrets, or port conflicts) prevent exercising it in a browser, do not attempt or retry screenshots and do not mention missing screenshots as a PR concern or in `PR_CONCERNS`. For eligible UI work, the agent lists the current task's captured PNG paths in the `pr_screenshots` metadata array, relative to the repository root (for example, `projects/nx-workspace/screenshots/localhost-3100-phone-light.png`). Create and update runners copy only those selected files into `.github/pr-screenshots/<sha256>.png` before their normal checks and commit. Invalid paths and non-PNG files fail publishing. Identical captures reuse the same asset path.

After committing, `pr-screenshots.py` verifies each asset's committed bytes and generates inline images for `merge-pr-body.py`'s `PR_SCREENSHOTS` input. Links use `../blob/<commit>/.github/pr-screenshots/<sha256>.png?raw=true`, following [GitHub's relative image syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#images). Captures remain available after VM cleanup and branch deletion, and become part of repository history. No upload service, extra credentials or Actions artifact download is needed.

The `## Screenshots` section contains a collapsible `<details><summary>Screenshots</summary>` block with blank lines around the images. It is the last section, after Concerns, Suggestions and `## Agentic Change History`, followed only by the footer. The merger moves and wraps existing legacy screenshot sections even when preserving their contents.

A new screenshot set replaces the PR's Screenshots section. Updates without captures preserve the existing section; an explicitly empty `PR_SCREENSHOTS` removes it. Local `ship-pr` uses the same helper with explicit paths, as described in the [UI task contract](../../docs/agent-support.md#task-contract).

## Ending without changes

A request the agent judges should change nothing is a decision, not a failure, when the agent says why
([no-change decisions](../../docs/agent-support.md#task-contract)). Every runner that can end with no changes asks for an
optional `no_changes_reason` in its metadata file and handles it through `no-changes.sh`:

- no changes and a non-empty reason: the runner prints `RESULT::no-changes` and `NO_CHANGES_REASON::<JSON string>` and
  exits 0; `write-pr-step-summary.sh` reports _Completed with no changes_ with the reason. `update-pr.sh` sets `outcome`
  and `no_changes_reason` step outputs for `manual-agentic-pr-update`'s own result step, and `update-pr-runner.sh` also
  comments the reason on the target PR;
- no changes and no reason: the run fails as before;
- the audits and prune keep their `AUDIT_CLEAN`/`COMMENT_CLEAN`/`INVENTORY_AUDIT_CLEAN`/`PRUNE_CLEAN` exit 0 and add the reason when the agent gave one.

`pnpm agentic-pr-create <id...>` prints the reason for such an id and does not count it as failed.

## Auditing the backlog

`pnpm agentic-pr-create-todo "<description>"` runs `create-todo.sh`. It refines the initial request using repo research, writes one actionable TODO entry, and includes the refined prompt in the PR summary. Use `/local-create-pr-todo <description>` locally. The `manual-agentic-pr-create-todo` workflow runs the same command on a hosted runner; runs queue behind an active one so rows do not conflict.

- CLI: `gh workflow run manual-agentic-pr-create-todo.yml -f description="<description>"`, with optional `-f model=opus` or `-f firewall=off`.
- From a Claude Code or Codex session, `/gh-create-todo [description]` writes a self-contained description from the request or, without one, the conversation's latest identified improvement, then dispatches it.

`pnpm agentic-pr-create-todo-audit` runs `audit-todo.sh`, the counterpart to `create-todo.sh`: instead of adding a row it
re-verifies the ones already there against the current tree, deleting rows whose problem is genuinely fixed and correcting
rows whose paths, quoted snippets, counts or scope have drifted. `cron-agentic-pr-create-todo-audit` runs the same script weekly.

- Dispatch: `gh workflow run cron-agentic-pr-create-todo-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean audit opens no PR — `audit-todo-runner.sh` prints `AUDIT_CLEAN` and exits 0 rather than raising an empty PR.
- The runner refuses to commit if an id disappeared without being reported as resolved, if an id was added or renumbered,
  or if any file other than `TODO.md` changed. Ids are the handle `pnpm agentic-pr-create <id>` resolves, so a table
  rewrite that quietly drops one is treated as a failure, not a diff to review.

## Auditing code comments

`pnpm agentic-pr-create-comment-audit` runs `comment-audit.sh`, which enforces the root `CONTEXT.md` comment rule across the
whole tree: it removes redundant comments and generator scaffolding with comment-only edits, keeping comments that explain
non-obvious reasons, constraints or traps, comments that are an empty block's only body, and `TODO`/`FIXME`/lint
directives. `cron-agentic-pr-create-comment-audit` runs the same script weekly (`10 6 * * 0`).

- Dispatch: `gh workflow run cron-agentic-pr-create-comment-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `comment-audit-runner.sh` prints `COMMENT_CLEAN` and exits 0 rather than raising an empty PR.
- The runner refuses to commit if `TODO.md`, a `migrations/` directory or Terraform state changed, if any file was added,
  deleted or renamed, or if more than 30 files changed. The skill asks for about 20, so skipped candidates become the
  next week's run.

## Auditing notes for typos

`pnpm agentic-pr-create-notes-typo-audit` runs `notes-typo-audit.sh`, which fixes clear spelling typos in `notes/` with
minimal in-place edits, using the image's `codespell` and `/usr/share/dict/words` to find candidates. Foreign-language
text, names, quoted titles and link targets stay as written. `cron-agentic-pr-create-notes-typo-audit` runs the same
script weekly (`25 5 * * 0`).

- Dispatch: `gh workflow run cron-agentic-pr-create-notes-typo-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `notes-typo-audit-runner.sh` prints `NOTES_TYPO_CLEAN` and exits 0 rather than raising an
  empty PR.
- The runner refuses to commit if anything outside `notes/**/*.md` changed, if any file was added, deleted or renamed, if
  any `](target)` link target changed, or if more than 30 files changed. The skill asks for about 25, so skipped
  candidates become the next week's run.

## Pruning dead code and stale docs

`pnpm agentic-pr-create-prune` runs `prune.sh`, which sweeps the whole tree for dead code, unused dependencies, broken
doc links and anchors, orphaned docs, scripts and workflows, and cheatsheet drift, then opens one PR removing only what a
repo-wide grep shows has zero references. `cron-agentic-pr-create-prune` runs the same script weekly.

- Dispatch: `gh workflow run cron-agentic-pr-create-prune.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `prune-runner.sh` prints `PRUNE_CLEAN` and exits 0 rather than raising an empty PR.
- The runner refuses to commit if `TODO.md`, a `migrations/` directory or Terraform state changed, if a file under
  `notes/` was added, deleted or renamed, or if more than 50 files changed. The skill asks for about 40; the runner's cap
  is the backstop that keeps a runaway sweep from becoming an unreviewable PR.

## Refreshing READMEs

`pnpm agentic-pr-create-readmes` runs `readmes.sh`, which applies the `update-readmes` skill against `docs/app-readme-pattern.md` and `pnpm repo-stats`, then opens one PR only when a README or generated repo count drifted. `cron-agentic-pr-create-readmes` runs the same script weekly (`25 6 * * 0`).

- Dispatch: `gh workflow run cron-agentic-pr-create-readmes.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `readmes-runner.sh` prints `README_CLEAN` and exits 0.
- The runner refuses to commit if any file other than a `README.md` or a repo-stats copy changed (so `TODO.md` is never touched), or if more than 20 files changed; the skipped candidates are listed in the PR.

The `AGENTS.md` adapters are committed symlinks to `CONTEXT.md`, which Claude Code reads directly from v2.1.277 (the image pins a later exact version), so the entrypoint's clone carries them and no step regenerates them per branch. The entrypoint still runs the Linux installer to install the shared skills. See [agent support](../../docs/agent-support.md).

## Auditing the inventories

`pnpm agentic-pr-create-inventory-audit` runs `inventory-audit.sh`, which checks `docs/fork-identity-inventory.md` and the
Secret Inventory in `docs/infrastructure/secret-management.md` against the tree, then opens one PR adding or correcting
missing and stale rows. `scripts/ci/inventory-drift.sh` supplies the greppable candidates (Vault and GCP Secret Manager
names read by workflows and Terraform, base identity values, identity-shaped values the doc never mentions); the agent
verifies each and covers the rest. `cron-agentic-pr-create-inventory-audit` runs it weekly (`25 7 * * 0`).

- Dispatch: `gh workflow run cron-agentic-pr-create-inventory-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `inventory-audit-runner.sh` prints `INVENTORY_AUDIT_CLEAN` and exits 0.
- The runner refuses to commit if any file other than the two inventory docs changed. The skill caps a run at 10 rows
  and reports the remainder as skipped candidates. Secret values are never read: the script and agent handle names only.

## Auditing documentation accuracy

`pnpm agentic-pr-create-audit` runs `audit-docs.sh`, which audits `docs/`, every `CONTEXT.md` and `README.md` and
code-adjacent docs for passages about legacy implementations that no longer apply and for current claims (commands,
script names, env vars, file paths, Swagger specs vs routes) the tree no longer backs, then opens one PR removing or
correcting them. It runs Opus by default (`--model` overrides). `cron-agentic-pr-create-audit` runs the same script
weekly (Sunday 06:40 UTC) and on dispatch. Spec/route drift lives in code, so it is reported as skipped, not edited.

- Dispatch: `gh workflow run cron-agentic-pr-create-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `audit-docs-runner.sh` prints `AUDIT_CLEAN` and exits 0.
- The runner refuses to commit if any non-Markdown file changed, if `notes/`, `docs/learning-timeline.md`,
  `TODO.md` or a changelog changed, or if more than 15 files changed. The skill fills the cap highest-value first and
  lists the rest as skipped in the PR body, so a re-run picks them up.

## Auditing free-tier documentation

`pnpm agentic-pr-create-free-tier-audit` runs `audit-free-tier.sh`, which checks that every cloud service in use has a
`## Free Tier` section in its notes/docs and a row in `docs/infrastructure/free-tier-infrastructure.md`, then opens one
PR adding or correcting entries only from verifiable sources. `cron-agentic-pr-create-free-tier-audit` runs the same
script weekly.

- Dispatch: `gh workflow run cron-agentic-pr-create-free-tier-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `audit-free-tier-runner.sh` prints `AUDIT_CLEAN` and exits 0.
- The runner refuses to commit if any non-Markdown file or `TODO.md` changed, if a file was added, deleted or renamed,
  or if more than 10 files changed; candidates over the cap or without a verifiable source are reported as skipped.

## Auditing agent context

`pnpm agentic-pr-create-context-audit` runs `audit-context.sh`, which slims every `CONTEXT.md`, shared skill body and
root Doc Map or required-reading document by replacing restated rules with links to their owner and compressing incident narratives, then
opens one PR citing where each removed fact is retained. It runs Opus by default (`--model` overrides).
`cron-agentic-pr-create-context-audit` runs the same script weekly.

- Dispatch: `gh workflow run cron-agentic-pr-create-context-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `audit-context-runner.sh` prints `AUDIT_CLEAN` and exits 0.
- The runner refuses to commit if any file outside that scope changed (including `notes/`,
  `docs/learning-timeline.md` and `TODO.md`), if a file was created, deleted or changed type (an adapter symlink
  rewritten as a regular file), if a `SKILL.md` frontmatter block changed, or if more than 15 files changed.

## Auditing the public URL registry

`pnpm agentic-pr-create-url-audit` runs `audit-urls.sh`, which checks that every public URL (each environment and demo) has
an Upptime entry, a project-overview card and a browser quick link, and every published Docker image a project-overview registry
entry and a README Containers row, then opens one PR fixing drift.
`cron-agentic-pr-create-url-audit` runs the same script weekly (`55 6 * * 0`).

- Dispatch: `gh workflow run cron-agentic-pr-create-url-audit.yml` (optional `-f model=`, `-f firewall=off`).
- A clean run opens no PR — `audit-urls-runner.sh` prints `URL_AUDIT_CLEAN` and exits 0.
- The runner refuses to commit if `TODO.md`, a `migrations/` directory or Terraform state changed, if a file under
  `notes/` was added, deleted or renamed, or if more than 15 files changed; drift beyond the cap is reported as skipped.

## Stack

- Language - Bash
- Tooling
  - Docker
  - Docker Compose
  - mise
  - Zsh
- Cloud providers
  - GitHub
- Services
  - Claude Code
  - Codex CLI
  - Ollama
- Secrets
  - Google Secret Manager
  - HashiCorp Vault
