---
name: local-session-cleanup
description: In vigilant-broccoli, remove worktrees, local branches and tmux sessions of merged or closed PRs under .claude/worktrees, stop servers and containers this conversation started plus anything listening on port 3000, then fast-forward main when safe.
---

Use the current vigilant-broccoli Git root. Outside this repo, ask which checkout to use; never default to the skill installation checkout.

Run only on explicit `local-session-cleanup` invocation. It deletes only what a finished PR or this conversation left behind; anything unfinished, dirty or ambiguous is reported and kept.

1. `git fetch origin main --prune` and `git worktree list --porcelain`. Candidates are worktrees under `.claude/worktrees/` only; never the main checkout or worktrees elsewhere.
2. For each candidate branch, run `gh pr list --head <branch> --state all --json number,url,state`. Without a PR, or with an open or draft one, keep it. A failed lookup is not evidence of a merged PR.
3. Remove a candidate only when its PR is `MERGED` or `CLOSED` and `git --no-optional-locks -C <worktree> status --short` is empty. For `CLOSED` unmerged PRs also require `git -C <worktree> cherry origin/main <branch>` to show no unpushed commits (`+` lines) beyond what the PR carried; otherwise keep and report it. Dirty trees are never forced.
4. Remove in order: `tmux kill-session -t '=vb-pr-<slug>'` if that exact session exists, `git worktree remove <worktree>` (never `--force`), then `git branch -D <branch>` (squash merges leave the branch unmerged by Git's definition, so `-d` fails), and `git push origin --delete <branch>` only if the remote branch still exists. Finish with `git worktree prune`.
5. Stop only servers and containers THIS conversation started and that were not running before it. Identify each by evidence from its own tool calls (background Bash commands and PIDs, ports it freed or bound, `docker run`/`docker compose up` containers it created, PM2 apps it started), then confirm it is still running with `lsof -nP -iTCP:<port> -sTCP:LISTEN`, `docker ps` or `pm2 jlist` before touching it. Keep and report anything that was up before the session, that the session only re-ran or reloaded (for example `pm2 reload`), or whose origin is unsure; main-checkout PM2 apps such as vb-manager-next always stay online. Port 3000 is the exception to the origin test: it is the repo's shared local dev/demo port, so whatever listens on it is stopped regardless of who started it, unless its PID belongs to a PM2 app (`pm2 jlist`) or its port is published by a Docker container, which are kept and reported.
6. Stop in order: SIGTERM the PID, then SIGKILL only if the port is still listening after a moment; `docker stop` then `docker rm` for containers it created (never `docker system prune`, and never remove images or volumes it did not create); `pm2 delete <name>` only for apps it started.
7. Fast-forward main only in an exclusive checkout that is on `main` with a clean tree: `git pull --ff-only origin main`. On another branch or with uncommitted work, do not switch, stash or pull; report that main is behind by `git rev-list --count main..origin/main`. Report divergence instead of merging.

Report one bullet per candidate: removed, or kept with the reason (open PR, no PR, dirty, unpushed commits, lookup failed), one bullet per server or container: stopped, or kept with the reason (pre-existing, re-run, unsure, not running), plus the main sync result.
