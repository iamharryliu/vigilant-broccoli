---
name: local-create-pr-claude
description: In vigilant-broccoli, research a feature, enhancement or fix request, settle blocking questions with the user, then start Claude in a detached tmux session on a fresh worktree to implement it and ship the PR.
---

Use the current vigilant-broccoli Git root. Outside this repo, ask which checkout to use; never default to the skill installation checkout.

Run only on explicit `local-create-pr-claude` invocation; it authorizes one tmux session whose agent implements the request and publishes a PR. Make no edits in this checkout.

1. Follow the [dispatch contract](../../../../docs/agent-support.md#dispatch-contract) (request, research, stop, ask, prompt).
2. Choose a branch `<committype>/<short-kebab-case-description>` per `docs/git-workflow.md` and create its worktree off freshly fetched `origin/main` under `.claude/worktrees/` so it survives session restarts:

   ```sh
   git fetch origin main
   git worktree add -b <branch> .claude/worktrees/<slug> origin/main
   ```

3. Append to the prompt: work only in this worktree, follow its `CONTEXT.md` files, implement and verify per the `local-create-pr` skill, then publish with the `ship-pr` skill, which this request authorizes.
4. Write the prompt to `/tmp/vb-local-pr-<slug>.prompt` and, once no questions were asked or after the user confirms it, start the finished-PR worktree sweep detached (it takes minutes; never wait on it) and then the session, with the contract's chosen Claude model as `<model>`:

   ```sh
   nohup scripts/shell/prune-merged-worktrees.sh "$PWD/.claude/worktrees/<slug>" >> /tmp/vb-prune-merged-worktrees.log 2>&1 &
   tmux new-session -d -s vb-pr-<slug> -c "$PWD/.claude/worktrees/<slug>" \
     'claude --model <model> --permission-mode auto "$(cat /tmp/vb-local-pr-<slug>.prompt)"'
   ```

5. Report the branch, worktree, prompt, model with its reason and `tmux attach -t vb-pr-<slug>`. Do not wait; the session ends with the agent's PR URL or a failure visible on attach. Add that the sweep was started (log `/tmp/vb-prune-merged-worktrees.log`): finished PRs' worktrees are swept automatically, and the new worktree and branch stay until its PR merges or closes and a later sweep or `/local-session-cleanup` removes them.
