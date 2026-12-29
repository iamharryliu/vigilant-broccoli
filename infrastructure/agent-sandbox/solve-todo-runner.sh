#!/bin/bash
set -euo pipefail

MODE=""
ID=""
TASK=""
REMOVAL_ID=""
TODO_REMOVAL_REQUEST_RE='^Remove TODO\.md row ([0-9a-f]{6})([.:[:space:]]|$)'
while [ $# -gt 0 ]; do
  case "$1" in
    --id)
      MODE=id
      ID=$2
      shift 2
      ;;
    --prompt)
      MODE=prompt
      TASK=$2
      shift 2
      ;;
    *)
      echo "Usage: solve-todo-runner.sh (--id <TODO_ID> | --prompt <text>)" >&2
      exit 1
      ;;
  esac
done

AGENT_RUNNER=${SOLVE_AGENT:-claude}
case "$AGENT_RUNNER" in
  claude | codex | ollama) ;;
  *)
    echo "ERROR: SOLVE_AGENT must be 'claude', 'codex' or 'ollama'." >&2
    exit 1
    ;;
esac
if [ "$AGENT_RUNNER" = codex ]; then
  MODEL=${CODEX_MODEL:-}
  RUNNER_LABEL=Codex
  PR_FOOTER='Generated with [Codex](https://openai.com/codex)'
  FALLBACK_TRAILER='Co-authored-by: Codex <noreply@openai.com>'
else
  MODEL=${SOLVE_MODEL:-sonnet}
  RUNNER_LABEL="Claude Code"
  PR_FOOTER='🤖 Generated with [Claude Code](https://claude.com/claude-code)'
  FALLBACK_TRAILER='Co-authored-by: Claude <noreply@anthropic.com>'
fi
if [ "$AGENT_RUNNER" = ollama ]; then
  MODEL=${OLLAMA_MODEL:-qwen3-coder:30b}
  RUNNER_LABEL="Ollama ($MODEL via Claude Code)"
  PR_FOOTER='Generated with [Ollama](https://ollama.com)'
  FALLBACK_TRAILER=''
fi
PREVIEW=${SOLVE_PREVIEW:-0}
REPO_DIR=${REPO_DIR:-$HOME/vigilant-broccoli}
META_FILE=${META_FILE:-/tmp/solve-meta.json}
PRE_COMMIT_HELPER="$REPO_DIR/infrastructure/agent-sandbox/run-pre-commit.sh"
MERGE_BODY_HELPER="$REPO_DIR/infrastructure/agent-sandbox/merge-pr-body.py"
TODO_ROWS_HELPER="$REPO_DIR/infrastructure/agent-sandbox/todo-rows.py"

cd "$REPO_DIR"
SKILL_INSTRUCTIONS=$(cat "$REPO_DIR/setup/dotfiles/agent-skills/local-create-pr/SKILL.md")
# shellcheck source=publish-pr.sh
. "$(dirname "${BASH_SOURCE[0]}")/publish-pr.sh"
# shellcheck source=no-changes.sh
. "$(dirname "${BASH_SOURCE[0]}")/no-changes.sh"
# shellcheck source=sandbox-rules.sh
. "$(dirname "${BASH_SOURCE[0]}")/sandbox-rules.sh"

QA_RULE="
- The PR does not exist yet: write the literal \"${PR_QA_PLACEHOLDER}\" wherever a QA row or CHANGELOG.md bullet needs this PR's link; the calling script replaces it with the PR link after opening the PR.
${FOLLOW_UP_TODOS_RULE}"

if [ "$MODE" = id ]; then
  # TODO items live as rows of one markdown table (ID | Type | Priority |
  # Agent | Effort | Model | Brief | Description | Recommended Fix). Extract the table
  # header plus the matching row, expanding <br> step separators and unescaping \| pipes so the
  # solver reads clean prose.
  TASK=$(awk -v id="$ID" '
    /^\|[[:space:]]*ID[[:space:]]*\|[[:space:]]*Type[[:space:]]*\|/ { header=$0 }
    $0 ~ ("^\\|[[:space:]]*" id "[[:space:]]*\\|") { print header; print; found=1; exit }
    END { if (!found) exit 1 }
  ' TODO.md | sed 's/<br>/\n/g; s/\\|/|/g')
  if [ -z "$TASK" ]; then
    echo "ERROR: no '${ID}' row in TODO.md" >&2
    exit 1
  fi
  BRANCH="agent/todo-${ID}"
  INTRO="Resolve this TODO item (already extracted from the repo root TODO.md):"
  REQUEST_TEXT=$ID
  SCOPE_RULE="- Do not run any git or gh commands and do not edit TODO.md beyond the QA row the skill asks for — branching, TODO.md cleanup, committing, pushing, and opening the PR are all handled by the calling script. TODO ${ID} is removed by the calling script once this run fully resolves it.${QA_RULE}"
elif [ "$MODE" = prompt ]; then
  SLUG=$(echo "$TASK" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-' | sed 's/^-*//;s/-*$//' | cut -c1-40)
  BRANCH="agent/task-${SLUG:-task}-$(date +%s)"
  INTRO="Accomplish this task:"
  REQUEST_TEXT=$TASK
  SCOPE_RULE="- Do not run any git or gh commands and do not edit TODO.md beyond the QA row the skill asks for — branching, TODO.md cleanup, committing, pushing, and opening the PR are all handled by the calling script.${QA_RULE}"
  # A request in this exact form is the user's authorization for a TODO-only
  # PR, the one case the "no changes besides TODO.md" guard below must let
  # through. Matching the request, not trusting the agent, keeps an agent from
  # dropping a row it merely failed to fix.
  if [[ $TASK =~ $TODO_REMOVAL_REQUEST_RE ]]; then
    REMOVAL_ID=${BASH_REMATCH[1]}
    BRANCH="agent/remove-todo-${REMOVAL_ID}"
    SCOPE_RULE="- This is a TODO-only removal: change no files, and declare ${REMOVAL_ID} in todo_ids so the calling script removes its TODO.md row. Base pr_title and summary on the stated reason. Do not run any git or gh commands."
  fi
else
  echo "Usage: solve-todo-runner.sh (--id <TODO_ID> | --prompt <text>)" >&2
  exit 1
fi

if [ -n "${GITHUB_ACTIONS:-}" ]; then
  REQUEST_SOURCE="GitHub Actions (manual-agentic-pr-create workflow, ${RUNNER_LABEL})"
elif [ -n "${SOLVE_ON_CODE_SERVER:-}" ]; then
  REQUEST_SOURCE="code-server VM (pnpm agentic-pr-create --vm, ${RUNNER_LABEL})"
else
  REQUEST_SOURCE="Local CLI (pnpm agentic-pr-create, ${RUNNER_LABEL})"
fi
if [ "$MODE" = id ]; then
  REQUEST_TRIGGER="TODO id \`${ID}\`"
else
  REQUEST_TRIGGER='--prompt'
fi
REQUEST_BODY=$(cat <<REQ
- **Source:** ${REQUEST_SOURCE}
- **Trigger:** ${REQUEST_TRIGGER}

${TASK}
REQ
)

git checkout -b "$BRANCH"
BASE_SHA=$(git rev-parse HEAD)
rm -f "$META_FILE"

if [ -n "${GITHUB_ACTIONS:-}" ]; then
  PR_HISTORY_SOURCE="GitHub Actions"
elif [ -n "${SOLVE_ON_CODE_SERVER:-}" ]; then
  PR_HISTORY_SOURCE="code-server VM"
else
  PR_HISTORY_SOURCE="Docker sandbox (local)"
fi
if [ "$MODE" = id ]; then
  PR_HISTORY_COMMAND="agentic-pr-create ${ID}"
  SALVAGE_TITLE="Resolve TODO ${ID}"
  FALLBACK_SUBJECT="chore: Resolve TODO ${ID}."
  FALLBACK_SUMMARY="- Resolve TODO ${ID}."
else
  PR_HISTORY_COMMAND="agentic-pr-create --prompt"
  SALVAGE_TITLE=$TASK
  FALLBACK_SUBJECT="chore: Complete agent task."
  FALLBACK_SUMMARY="- ${TASK}"
fi

SALVAGE_ENABLED=1
[ "$PREVIEW" != 1 ] || SALVAGE_ENABLED=0
salvage_on_failure() {
  local exit_code=$?
  trap - EXIT
  set +e
  [ -z "${CODEX_RUN_HOME:-}" ] || rm -rf "$CODEX_RUN_HOME"
  [ "$exit_code" -eq 0 ] && exit 0
  [ "$SALVAGE_ENABLED" = 1 ] || exit "$exit_code"

  echo "Runner exited with status $exit_code — checking for salvageable work on $BRANCH" >&2
  pr_salvage "$BRANCH" "$BASE_SHA" "$SALVAGE_TITLE" "$REQUEST_BODY" "$exit_code"
  exit "$exit_code"
}
trap salvage_on_failure EXIT

PREVIEW_RULE=""
if [ "$PREVIEW" = 1 ]; then
  PREVIEW_RULE="- This is a development preview: retain edits without committing or publishing. Report validation and remaining work; use --agent ollama in ready-to-run follow-up commands."
fi

PROMPT=$(cat <<EOF
You are running non-interactively in a fresh clone of vigilant-broccoli, on a dedicated branch. $INTRO

$TASK

Follow these shared task instructions:

$SKILL_INSTRUCTIONS

Sandbox execution rules:
- You are already inside the unattended sandbox mentioned in the skill; complete the task here without launching another sandbox.
$SANDBOX_NETWORK_RULE
$SCOPE_RULE
$PREVIEW_RULE
- Produce exactly one pull request. If the task is too large or bundles independent changes that cannot be reviewed as one diff, make no changes and record the reason in no_changes_reason; a human re-scopes it.
- When finished, write $META_FILE containing only a JSON object with these fields (strings unless noted):
  - commit_type: one of ${COMMIT_TYPES// /, }
  - commit_scope: the affected app/service/lib name, or "" when the change is not scoped to one
  - commit_message: capitalized, concise, focused on why not what, ending with a period
  - co_authored_by: the Co-Authored-By trailer line specified by your environment for the model authoring the commit, or "$FALLBACK_TRAILER" when no such trailer is specified
  - pr_title: the pull request title in the form "<committype>(<scope>): <Message>." (scope omitted when unscoped)
  - pr_summary: brief markdown (about 80 words in total) for the PR "## Summary" section, in two subsections: "### Why" (one or two bullets on the problem or request motivating the PR) and "### Changes" (at most four bullets on what changed, naming the key paths, no per-file inventory)
  - pr_screenshots: array of repo-relative PNG paths captured for this change under projects/nx-workspace/screenshots/; omit or [] when none. The runner commits these images and embeds them in the PR body. Screenshots are required only when the changed page or component is reachable and renderable without authentication. If authentication or unavailable dependencies (a missing backend or secrets, or port conflicts) prevent exercising it in a browser, do not attempt or retry screenshots and do not mention missing screenshots as a PR concern or in PR_CONCERNS.
  - pr_next_steps: markdown checklist for the PR "## Next steps" section — concrete remaining actions for the human (manual commands to run, UI/manual spot checks, watching CI to green, then one item per piece of work deliberately left out, written as a brief step in words, followed by its TODO.md id when a row covers it, e.g. "- [ ] Migrate the remaining routes to the new client (TODO \`abc123\`)", or when no row exists a ready-to-run \`pnpm agentic-pr-create --prompt "<task>"\`; never list a bare id), or "- [ ] Merge once CI is green" when nothing else is left
  - pr_suggestions: markdown bullet points for the PR "## Suggestions" section — follow-up recommendations for the reviewer (gaps, risks, related cleanups worth a separate PR), or "" when there are none
  - pr_concerns: markdown bullet points for the PR "## Concerns" section — problems the reviewer must weigh before merging (risks, known limitations, unverified behavior, unresolved questions, assumptions that may be wrong), or "" when there are none. Keep these out of pr_suggestions, which is only for optional follow-up work
  - todo_ids: array of the TODO.md ids this change fully resolves (omit or [] when none)
$FOLLOW_UP_TODOS_FIELD
$NO_CHANGES_FIELD
EOF
)

CODEX_LOGGED_IN=0
agent_invoke() {
  local prompt=$1
  case "$AGENT_RUNNER" in
    ollama)
      env -u CLAUDE_CODE_OAUTH_TOKEN -u GH_TOKEN -u GITHUB_TOKEN \
        ANTHROPIC_BASE_URL="${OLLAMA_BASE_URL:?OLLAMA_BASE_URL is required}" \
        ANTHROPIC_AUTH_TOKEN=ollama ANTHROPIC_API_KEY= \
        ANTHROPIC_DEFAULT_HAIKU_MODEL="$MODEL" \
        ANTHROPIC_DEFAULT_SONNET_MODEL="$MODEL" \
        ANTHROPIC_DEFAULT_OPUS_MODEL="$MODEL" \
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
        claude -p "$prompt" --dangerously-skip-permissions --model "$MODEL" \
        --disallowedTools "Bash(git:*)" "Bash(gh:*)" "WebSearch" "WebFetch"
      ;;
    claude)
      # Auto mode's classifier blocks exfiltration, credential reads and remote
      # code execution, which matters most on the firewall-less --vm path.
      # SOLVE_PERMISSION_MODE=bypass restores --dangerously-skip-permissions.
      local permission_args=(--permission-mode auto)
      [ "${SOLVE_PERMISSION_MODE:-auto}" != bypass ] || permission_args=(--dangerously-skip-permissions)
      claude -p "$prompt" "${permission_args[@]}" --model "$MODEL" \
        --disallowedTools "Bash(git commit:*)" "Bash(git push:*)" "Bash(git checkout:*)" "Bash(git switch:*)" "Bash(gh:*)"
      ;;
    codex)
      # CODEX_SIGNED_IN: the dev sandbox's own Codex login (~/.codex) and sessions
      # are used as-is, so there is no access token and no throwaway home.
      if [ "$CODEX_LOGGED_IN" = 0 ] && [ "${CODEX_SIGNED_IN:-0}" != 1 ]; then
        if [ -z "${AGENT_CODEX_ACCESS_TOKEN:-}" ]; then
          echo "ERROR: AGENT_CODEX_ACCESS_TOKEN is required for SOLVE_AGENT=codex." >&2
          return 1
        fi
        # Not under /tmp: workspace-write leaves /tmp writable for $META_FILE, so
        # the agent could read the access token out of $CODEX_HOME/auth.json.
        CODEX_RUN_HOME=$(mktemp -d "$HOME/.codex-run.XXXXXX")
        export CODEX_HOME=$CODEX_RUN_HOME
        printf '%s\n' "$AGENT_CODEX_ACCESS_TOKEN" | codex login --with-access-token >/dev/null
        unset AGENT_CODEX_ACCESS_TOKEN CODEX_ACCESS_TOKEN OPENAI_API_KEY CODEX_API_KEY
        CODEX_LOGGED_IN=1
      fi

      local codex_args=(
        exec
        --cd "$REPO_DIR"
        # Codex ignores a repo-local .codex/config.toml, and this runner's
        # $CODEX_HOME is a fresh directory, so the limit has to be passed here:
        # the root CONTEXT.md is over the 32 KiB default and would be silently
        # truncated.
        -c project_doc_max_bytes=65536
        # --approve-for-me selects the workspace-write sandbox itself and Codex
        # rejects combining it with --sandbox.
        --approve-for-me
        --output-last-message "${CODEX_LAST_MESSAGE_FILE:-/tmp/codex-last-message.txt}"
      )
      [ "${CODEX_SIGNED_IN:-0}" = 1 ] || codex_args+=(--ephemeral)
      [ -z "$MODEL" ] || codex_args+=(--model "$MODEL")
      # No GitHub credentials: codex exec has no tool deny-list of its own, so
      # dropping the token is what keeps the agent off the push/PR path that the
      # Claude branch blocks with --disallowedTools.
      env -u GH_TOKEN -u GITHUB_TOKEN codex "${codex_args[@]}" "$prompt"
      ;;
  esac
}

agent_invoke "$PROMPT"
normalize_meta "$META_FILE"

if [ "$AGENT_RUNNER" = ollama ]; then
  jq -e 'type == "object"' "$META_FILE" >/dev/null || {
    echo "ERROR: the local agent did not produce valid metadata; its checkout is retained." >&2
    exit 1
  }
fi

git checkout "$BRANCH"
[ "$(git rev-parse HEAD)" = "$BASE_SHA" ] || git reset --soft "$BASE_SHA"

if [ -z "$REMOVAL_ID" ] && [ -z "$(git status --porcelain)" ]; then
  no_changes_exit "$META_FILE" "no changes produced — task was not completed."
fi

pr_validate_todo_ids "$META_FILE" "$BASE_SHA" "$REQUEST_TEXT"

RESOLVED_IDS=()
while IFS= read -r resolved_id; do
  [ -z "$resolved_id" ] || RESOLVED_IDS+=("$resolved_id")
done < <(pr_current_todo_ids "$META_FILE" "${ID:-}")
pr_restore_todo_edits "$BASE_SHA" ${RESOLVED_IDS[@]+"${RESOLVED_IDS[@]}"}
pr_apply_todo_cleanup "$BASE_SHA" ${RESOLVED_IDS[@]+"${RESOLVED_IDS[@]}"}
if [ -n "$REMOVAL_ID" ]; then
  if [ "${RESOLVED_IDS[*]-}" != "$REMOVAL_ID" ] || [ -n "$(git status --porcelain -- ':(exclude)TODO.md')" ] || [ -z "$(git status --porcelain -- TODO.md)" ]; then
    no_changes_exit "$META_FILE" "TODO-only removal of ${REMOVAL_ID} must remove exactly that row and change nothing else."
  fi
elif [ -z "$(git status --porcelain -- ':(exclude)TODO.md')" ]; then
  # Also stops a run whose only edit is a QA row: there is nothing to check.
  no_changes_exit "$META_FILE" "no changes besides TODO.md${RESOLVED_IDS[*]:+ — ${RESOLVED_IDS[*]} not resolved}."
else
  # After the guard above, so follow-up rows alone never count as work to publish.
  pr_apply_follow_up_todos "$META_FILE"
fi

if [ "$PREVIEW" = 1 ]; then
  bash "$PRE_COMMIT_HELPER"
  echo "LOCAL_PREVIEW::Changes retained in $REPO_DIR; metadata: $META_FILE"
  exit 0
fi

pr_publish "$BRANCH" "$BASE_SHA" "$TASK" "$FALLBACK_SUBJECT" "$FALLBACK_SUMMARY" || exit 1
SALVAGE_ENABLED=0
