#!/bin/bash
# Removes the worktrees, local and remote branches and tmux sessions that merged or closed PRs left under the main checkout's .claude/worktrees/, keeping anything open, dirty, unpushed or ambiguous, then kills orphaned vb-pr-* tmux sessions. Prints one line per candidate.
# The worktree it runs from is never removed; a new or update-PR worktree has no PR or an open one, so callers need not exclude it.
# Safe to run concurrently: removal never forces, so a tree another run already removed, or a dirty or locked one, is reported as kept.
#   --background  detach, log to /tmp/vb-prune-merged-worktrees.log (overwritten per sweep) and return at once
set -uo pipefail

LOG=/tmp/vb-prune-merged-worktrees.log
if [ "${1:-}" = --background ]; then
  nohup "$(cd "$(dirname "$0")" && pwd -P)/$(basename "$0")" >"$LOG" 2>&1 &
  echo "worktree sweep started (log $LOG)"
  exit 0
fi

MAIN_ROOT=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)") || exit 1
MAIN_ROOT=$(cd "$MAIN_ROOT" && pwd -P) || exit 1
WORKTREES_DIR="$MAIN_ROOT/.claude/worktrees/"
CURRENT=$(cd "$(git rev-parse --show-toplevel)" && pwd -P) || exit 1
cd "$MAIN_ROOT" || exit 1

# With several open PRs on one head, any open one keeps the worktree; otherwise the newest decides.
PR_STATE_JQ='if length == 0 then "NONE" elif any(.[]; .state == "OPEN") then (map(select(.state == "OPEN"))[0] | "OPEN \(.url)") else (.[0] | "\(.state) \(.url)") end'

keep() { echo "kept $1: $2"; }

# Removed trees are renamed within .claude/worktrees (never /tmp, where mv could become a slow copy) so removal is instant, then deleted in the background.
TRASH=()

prune_candidate() {
  local worktree=$1 branch=$2 locked=$3
  local slug lookup state url status unpushed notes=""
  slug=$(basename "$worktree")

  if [ "$worktree" = "$CURRENT" ]; then keep "$worktree" "skipped (caller's worktree)"; return; fi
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
  # Dirty and locked trees were kept above, so the checks git worktree remove would add are already done.
  local trash="${WORKTREES_DIR}.trash-$slug-$(date +%s)" remove_error
  if ! remove_error=$(mv "$worktree" "$trash" 2>&1); then
    keep "$worktree ($branch)" "worktree move failed${notes}: ${remove_error//$'\n'/ }"
    return
  fi
  TRASH+=("$trash")
  # The branch counts as checked out until the moved tree's admin entry is pruned.
  git worktree prune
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

has_agent() {
  local pid=$1 child
  case $(ps -o comm= -p "$pid" 2>/dev/null) in *claude* | *codex*) return 0 ;; esac
  for child in $(pgrep -P "$pid" 2>/dev/null); do has_agent "$child" && return 0; done
  return 1
}

# Sessions whose worktree is already gone are never reached by prune_candidate. A session is kept when an agent runs in it or its panes cannot be read.
prune_orphan_sessions() {
  command -v tmux >/dev/null 2>&1 || return 0
  local sessions session slug pid panes found
  sessions=$(tmux ls -F '#{session_name}' 2>/dev/null) || return 0
  while IFS= read -r session; do
    case $session in vb-pr-?*) ;; *) continue ;; esac
    slug=${session#vb-pr-}
    [ -d "$WORKTREES_DIR$slug" ] && continue
    if grep -qx "worktree $WORKTREES_DIR$slug" <<<"$(git worktree list --porcelain)"; then continue; fi
    if ! panes=$(tmux list-panes -t "=$session" -F '#{pane_pid}' 2>/dev/null); then
      keep "tmux $session" "orphan, panes unreadable"
      continue
    fi
    found=0
    for pid in $panes; do has_agent "$pid" && found=1; done
    if [ "$found" = 1 ]; then keep "tmux $session" "orphan, agent running"; continue; fi
    if tmux kill-session -t "=$session" 2>/dev/null; then echo "removed tmux $session (orphan)"; else keep "tmux $session" "orphan, kill failed"; fi
  done <<<"$sessions"
}

echo "prune-merged-worktrees $(date -u '+%Y-%m-%dT%H:%M:%SZ') in $MAIN_ROOT"
git fetch --quiet origin main --prune || echo "warning: fetch failed; origin/main may be stale"

# Trash a killed or interrupted earlier sweep left behind; a concurrent sweep deleting the same tree is harmless.
for leftover in "$WORKTREES_DIR".trash-*; do
  [ -d "$leftover" ] && TRASH+=("$leftover")
done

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
[ "${#TRASH[@]}" -gt 0 ] && ( rm -rf -- "${TRASH[@]}" >/dev/null 2>&1 & )
prune_orphan_sessions
