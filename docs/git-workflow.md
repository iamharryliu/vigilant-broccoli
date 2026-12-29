# Git Workflow

Branching, publishing and synchronization conventions for this repository.

## Table of Contents

- [Conventions](#conventions)
- [Commit message enforcement](#commit-message-enforcement)
- [Concurrent Agent Sessions](#concurrent-agent-sessions)
- [Fresh Worktree Prep](#fresh-worktree-prep)
- [Finished Worktree Cleanup](#finished-worktree-cleanup)
- [Staying Current With `main`](#staying-current-with-main)

## Conventions

`ship-pr` implements these rules; update this source first. Standing authorization and safety rules remain in [root context](../CONTEXT.md#git).

- **Branches:** `<committype>/<short-kebab-case-description>`, from freshly fetched `origin/main` unless continuing the task's existing branch.
- **Types:** `feat`, `fix`, `ci`, `chore`, `docs`, `refactor`, `enhancement`, `security`, `infrastructure`. Add a type only if none fits, in both `commitlint.config.mjs` and `COMMIT_TYPES` in `infrastructure/agent-sandbox/commit-subject.sh`.
- **Commits and PR titles:** `<type>(<scope>): <Capitalized message>.` Scope is the affected app/service/lib, omitted for unscoped changes. Explain why concisely; end with a period. Commits use the authoring environment's `Co-Authored-By` trailer, never a hardcoded model name.
- **PR body:** keep `## Summary` and `## Next steps` current for the full PR. Summary is brief (about 80 words) with `### Why` (one or two bullets on the motivating problem) and `### Changes` (at most four bullets, key paths only). Next steps are remaining manual commands, UI checks, CI and merge; if only merging remains, say so. Left-out work is a brief written step followed by its TODO id when a row covers it (`- [ ] Migrate the remaining routes (TODO \`abc123\`)`), never a bare id. For UI checks, name apps/routes/components, affected shared consumers and expected behavior. Check off only completed work and record blockers. Use the environment's attribution when provided. Update an existing branch PR instead of opening another.
- **Screenshots:** eligibility, capture, wrapping and section placement follow the [UI task contract](./agent-support.md#task-contract). `pr-screenshots.py --prepare` copies selected captures into tracked assets before the normal commit; its rendering mode verifies the committed bytes and supplies `PR_SCREENSHOTS` to `merge-pr-body.py`. A nonempty value replaces `## Screenshots`; unset preserves the existing section, and an explicitly empty value removes it.
- **Concerns, suggestions and history:** all publishing flows use `infrastructure/agent-sandbox/merge-pr-body.py` for optional `## Concerns` (risks, limitations, unverified behavior, open questions the reviewer must weigh), `## Suggestions` (optional follow-up work only) and appended `## Agentic Change History` rows (`Date | Source | Command | Prompt | Summary`). Sources are `Local agent (Claude Code)`, `Local agent (Codex)`, `GitHub Actions` or `Docker sandbox (local)`.
- **Publishing parity:** changes to body sections, `pr_title`/`pr_summary`/`pr_next_steps`/`pr_concerns`/`pr_suggestions`/`pr_screenshots`, fallbacks or history fields must be mirrored across `ship-pr`, sandbox runners, `publish-pr.sh`, `commit-subject.sh` and `merge-pr-body.py`. Search consumers before changing the contract; follow [entry-point parity](./agent-support.md#entry-point-parity).

## Commit message enforcement

[commitlint.config.mjs](../commitlint.config.mjs) requires the types above, optional lower-case scope and capitalized subject ending in a period. Merge commits and GitHub Copilot Autofix commits (`Potential fix for pull request finding …`) are ignored; header/body/footer lengths and attribution footers are unconstrained.

A local `commit-msg` hook (pre-commit's `commitlint`, installed by `pre-commit install`) rejects a bad message before the commit exists; a bad commit already pushed cannot be fixed without an amend and force-push. `ci-pr-check` checks PR titles and commits again. See [workflow checks](./ci/workflow-conventions.md#commit-message-checks) and the [quality-tool inventory](./code-quality-tools.md). Check a message locally with `printf '%s\n' 'feat(hearth): Add a page.' | npx commitlint`.

## Concurrent Agent Sessions

Sessions attached to one checkout share `HEAD`, the index and stash. Ownership, worktree, stash and staged-peer-work rules are in [root context](../CONTEXT.md#git); additionally:

- A subagent list does not enumerate independent sessions; an empty `ListAgents` result never proves exclusive use and is at most a best-effort hint. Create the worktree without holding for peer acknowledgement.
- Even in an exclusively owned checkout, commit by pathspec and never stash; the root pathspec form commits the named working-tree files and leaves other index entries alone.
- Syncing in place requires a clean, exclusive checkout and does not authorize committing pending work to clean it.
- Restore the original branch only if your workflow switched it in an exclusive checkout; never switch a peer's branch during cleanup.

## Fresh Worktree Prep

A new worktree has no `node_modules` and none of the gitignored generated files, so the first pre-commit run fails (and installs dependencies as a side effect) unless you prepare first. Do this right after `git worktree add`, before the first commit:

- Run `pnpm worktree:prep` from the worktree root: it runs `pnpm install` (the root `postinstall` also installs `projects/nx-workspace`) and builds the generated files below. Hooks otherwise install lazily and the first commit attempt fails with "Could not find Nx modules".
- Gitignored generated files (Hearth's `src/lib/generated/in-season-produce.json`, [why](../projects/nx-workspace/apps/hearth/docs/features/in-season-produce.md)) are produced by Nx `generate-*` targets that `typecheck`, `lint` and `build` depend on. `pnpm worktree:prep` builds them up front for editors and ad-hoc `tsc`; add a new `generate-*` target to `scripts/shell/prep-worktree.sh`. A lint-staged hook must therefore run the Nx target (`pnpm nx run hearth:typecheck`), never a bare `tsc`; a `TS2307: Cannot find module './generated/…'` in a hook means a hook bypasses Nx, so fix the hook.
- Format with the worktree's own Prettier (run it from inside the worktree); the repo config is `.prettierrc.json`, and passing the YAML `.prettierrc` errors.
- After every `git commit`, check `git log -1` and `git status` before pushing or opening a PR. A failed hook leaves the changes staged with no commit, and piping hook output through `tail` hides that.
- Fetch and compare with `origin/main` immediately before pushing; slow hooks let main move, and a PR opened first needs an extra merge commit.

Fix or document here a step that keeps failing for an unlisted reason, per the [root tooling-friction rule](../CONTEXT.md#git).

## Finished Worktree Cleanup

Each tmux-dispatched or `ship-pr` PR leaves a worktree under `.claude/worktrees/`, its branch and a `vb-pr-<slug>` tmux session. `pnpm worktree:prune-merged` ([`prune-merged-worktrees.sh`](../scripts/shell/prune-merged-worktrees.sh)) removes those whose PR is merged or closed, keeping anything open, dirty, locked, unpushed or with a failed PR lookup, then kills `vb-pr-<slug>` sessions left with no worktree (never `vb`, and never one with a `claude` or `codex` process in its pane tree). It prints one `removed`/`kept` line per candidate.

- `ship-pr` starts it detached after publishing, and `local-create-pr-claude`, `local-create-pr-codex` and `local-update-pr-claude` before starting their session, none needing to exclude their own worktree, which the script keeps because its PR is open or missing; `/local-session-cleanup` runs it in the foreground. The skills pass `--background`, which detaches the sweep and writes its log to `/tmp/vb-prune-merged-worktrees.log`, overwritten by each sweep.
- Deleting a tree is slow (minutes for about 16 worktrees, mostly `node_modules`), so the script renames each removed tree to `.claude/worktrees/.trash-<name>-<timestamp>` (same filesystem, so instant), prunes its admin entry and deletes the trash in the background, as `localcleanup` does. Leftover `.trash-*` from an interrupted sweep is deleted by the next one. Skills still never wait on the sweep: a PR report must not block or fail on it.
- Concurrent sweeps are safe because nothing is forced: a tree a peer already moved makes the `mv` fail, and the script reports it as kept; dirty and locked trees are kept before any move.
- Skills run the copy in the checkout they publish or dispatch from, since the main checkout may lag `origin/main`; the script switches to the main checkout's root itself.
- An empty `gh pr list --head` returns every PR, so the script keeps a detached-HEAD worktree without looking one up. Squash merges always leave `git cherry` `+` lines, so only closed-unmerged PRs get the unpushed-commits check.
- Servers, containers, tmux sessions not tied to a removed worktree and the `main` fast-forward stay with `/local-session-cleanup`.

## Staying Current With `main`

Sync when starting work, before pushing and when main moves while a branch is open. `ship-pr` syncs before publishing.

- Fetch first; `git rev-list --left-right --count origin/main...HEAD` reports missing/additional commits.
- On a feature branch, merge with `git merge --no-edit origin/main`; add `--no-ff` when the dotfiles `pull.ff = only` is active, which makes a plain merge of a diverged branch abort with "Not possible to fast-forward". A branch whose Markdown tables are still padded (cut before [table compaction](./code-quality-tools.md)) merges with `git merge --no-edit -X renormalize origin/main`, which compacts both sides before comparing them. Never rebase: publishing a rewritten branch would require a forbidden force-push. PRs squash-merge, so these integration commits do not enter main's history.
- On main, use `git pull --ff-only origin main`; report divergence instead of merging over it.
- Enable `git rerere` (`git config rerere.enabled true`) to reuse conflict resolutions.
