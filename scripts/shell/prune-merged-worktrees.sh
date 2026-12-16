#!/bin/bash
# Removes the worktrees, local and remote branches and tmux sessions that merged or closed PRs left under the main checkout's .claude/worktrees/, keeping anything open, dirty, unpushed or ambiguous. Prints one line per candidate.
#   $1 optional worktree path to keep (the caller's own worktree, whose PR is still open)
# Safe to run concurrently: removal never forces, so a tree another run already removed, or a dirty or locked one, is reported as kept.
set -uo pipefail

MAIN_ROOT=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)") || exit 1
MAIN_ROOT=$(cd "$MAIN_ROOT" && pwd -P) || exit 1
WORKTREES_DIR="$MAIN_ROOT/.claude/worktrees/"
CURRENT=$(cd "$(git rev-parse --show-toplevel)" && pwd -P) || exit 1
SKIP=${1:+$(cd "$1" 2>/dev/null && pwd -P || printf '%s' "$1")}
cd "$MAIN_ROOT" || exit 1

# With several open PRs on one head, any open one keeps the worktree; otherwise the newest decides.
PR_STATE_JQ='if length == 0 then "NONE" elif any(.[]; .state == "OPEN") then (map(select(.state == "OPEN"))[0] | "OPEN \(.url)") else (.[0] | "\(.state) \(.url)") end'

keep() { echo "kept $1: $2"; }

prune_candidate() {
  local worktree=$1 branch=$2 locked=$3
  local slug lookup state url status unpushed notes=""
  slug=$(basename "$worktree")

  if [ "$worktree" = "$CURRENT" ] || [ "$worktree" = "$SKIP" ]; then keep "$worktree" "skipped (caller's worktree)"; return; fi
  # An empty --head matches every PR, so a detached HEAD must never reach gh.
  if [ -z "$branch" ]; then keep "$worktree" "detached HEAD, no branch"; return; fi
  if [ "$locked" = 1 ]; then keep "$worktree ($branch)" "locked"; return; fi

  if ! lookup=$(gh pr list --head "$branch" --state all --json number,url,state --jq "$PR_STATE_JQ" 2>&1); then
    keep "$worktree ($branch)" "PR lookup failed: ${lookup//$'\n'/ }"
    return
  fi
  state=${lookup%% *}
  url=${lookup#* }
  case $state in
    NONE) keep "$worktree ($branch)" "no PR"; return ;;
    OPEN) keep "$worktree ($branch)" "open PR $url"; return ;;
    MERGED | CLOSED) ;;
    *) keep "$worktree ($branch)" "unexpected PR state $lookup"; return ;;
  esac

  if ! status=$(git --no-optional-locks -C "$worktree" status --short 2>&1); then
    keep "$worktree ($branch)" "status failed: ${status//$'\n'/ }"
    return
  fi
  if [ -n "$status" ]; then keep "$worktree ($branch)" "dirty ($state PR $url)"; return; fi

  # Squash merges always leave + lines, so only closed-unmerged PRs get the cherry check.
  if [ "$state" = CLOSED ]; then
    if ! unpushed=$(git -C "$worktree" cherry origin/main "$branch" 2>&1); then
      keep "$worktree ($branch)" "cherry failed: ${unpushed//$'\n'/ }"
      return
    fi
    if printf '%s\n' "$unpushed" | grep -q '^+'; then keep "$worktree ($branch)" "unpushed commits (CLOSED PR $url)"; return; fi
  fi

  # The session's shell holds the tree open, so it goes first.
  if command -v tmux >/dev/null 2>&1 && tmux has-session -t "=vb-pr-$slug" 2>/dev/null; then
    tmux kill-session -t "=vb-pr-$slug" 2>/dev/null && notes="$notes, killed tmux vb-pr-$slug"
  fi
  local remove_error
  if ! remove_error=$(git worktree remove "$worktree" 2>&1); then
    keep "$worktree ($branch)" "worktree remove failed${notes}: ${remove_error//$'\n'/ }"
    return
  fi
  git branch -D "$branch" >/dev/null 2>&1 || notes="$notes, local branch already gone"
  if git ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null 2>&1; then
    if git push --quiet origin --delete "$branch" 2>/dev/null; then
      notes="$notes, deleted remote branch"
    else
      notes="$notes, remote branch delete failed"
    fi
  fi
  echo "removed $worktree ($branch, $state PR $url$notes)"
}

echo "prune-merged-worktrees $(date -u '+%Y-%m-%dT%H:%M:%SZ') in $MAIN_ROOT"
git fetch --quiet origin main --prune || echo "warning: fetch failed; origin/main may be stale"

worktree="" branch="" locked=0
while IFS= read -r line; do
  case $line in
    "worktree "*) worktree=${line#worktree } branch="" locked=0 ;;
    "branch refs/heads/"*) branch=${line#branch refs/heads/} ;;
    locked | "locked "*) locked=1 ;;
    "")
      case $worktree in "$WORKTREES_DIR"?*) prune_candidate "$worktree" "$branch" "$locked" ;; esac
      worktree=""
      ;;
  esac
done < <(git worktree list --porcelain && echo)

git worktree prune
