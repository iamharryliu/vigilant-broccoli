#!/bin/bash
# `agentic-pr-create --vm`: solves in the code-server container on the OCI VM
# instead of local Docker sandboxes. solve-vm-session.sh starts one detached
# tmux session per request there, so this returns once they are running.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
AGENT=$1
MODEL=$2
CODEX_MODEL=$3
PROMPT=$4
shift 4
IDS=("$@")
OCI_SSH="$REPO_ROOT/scripts/shell/oci-ssh.sh"
VM_SSH_OUTPUT=oci_code_server_ssh_host
TOKEN_FILE=/opt/code-server/secrets/gh-token.json

if [ -n "${GITHUB_ACTIONS:-}" ]; then
  echo "ERROR: --vm is a workstation entry point; use the corresponding manual-agentic workflow in Actions." >&2
  exit 1
fi

REQUESTS=()
if [ "${IDS[0]:-}" = --update ]; then
  REQUESTS=("${IDS[@]}")
elif [ -n "$PROMPT" ]; then
  REQUESTS=(--prompt "$PROMPT")
else
  for id in "${IDS[@]}"; do
    grep -qE "^\|[[:space:]]*${id}[[:space:]]*\|" "$REPO_ROOT/TODO.md" || echo "WARNING: no '${id}' row in local TODO.md (the VM solves fresh main)" >&2
    REQUESTS+=(--id "$id")
  done
fi

# The VM never holds the GitHub App key, so each launch delivers a fresh
# 1-hour installation token to the file the container's gh wrapper reads. All
# sessions share that file, so a later launch also extends earlier runs.
# A signed-in Codex solve needs no Vault token, so the loader must not require one.
SIGNED_IN=${VM_CODEX_SIGNED_IN:-0}
AGENT_RUNNER=$AGENT CODEX_SIGNED_IN=$SIGNED_IN . "$SCRIPT_DIR/load-env-from-vault.sh"
if [ -z "${GH_TOKEN:-}" ]; then
  echo "ERROR: no GitHub token available — solves cannot push or open PRs." >&2
  exit 1
fi
echo "Delivering a fresh GitHub App token to the code-server VM..." >&2
jq -n --arg token "$GH_TOKEN" --argjson expires_at "$(($(date +%s) + 3600))" '{token: $token, expires_at: $expires_at}' \
  | "$OCI_SSH" "$VM_SSH_OUTPUT" "sudo install -m 0600 -o 1000 -g 1000 /dev/stdin $TOKEN_FILE"

# Without a Vault token (or with --codex-signed-in) Codex falls back to the
# login made in the VM's terminal, kept in the persistent /config volume. Fail
# before launching rather than inside a detached tmux session nobody watches.
if [ "$AGENT" = codex ]; then
  if [ "$SIGNED_IN" != 1 ] && [ -z "${AGENT_CODEX_ACCESS_TOKEN:-}" ]; then
    SIGNED_IN=1
    echo "No AGENT_CODEX_ACCESS_TOKEN in Vault; falling back to the Codex login on the VM." >&2
  fi
  if [ "$SIGNED_IN" = 1 ] && ! "$OCI_SSH" "$VM_SSH_OUTPUT" \
    "sudo docker exec -u abc -e HOME=/config code-server test -s /config/.codex/auth.json"; then
    echo "ERROR: no Codex login on the VM and no AGENT_CODEX_ACCESS_TOKEN in Vault. Open https://shell.vigilant-broccoli.app/, run 'codex login --device-auth' (device-code sign-in works headless), then retry." >&2
    exit 1
  fi
fi

# The Codex access token rides the same SSH stdin as the session script, as a
# variable assignment prepended to it: never argv (visible in ps) and never
# Terraform state or cloud-init. solve-vm-session.sh hands it to each run
# through a 0600 file that run_solve deletes before the runner starts.
printf -v SESSION_ARGS '%q ' "$AGENT" "$MODEL" "$CODEX_MODEL" "$SIGNED_IN" "${REQUESTS[@]}"
{
  { [ "$AGENT" != codex ] || [ "$SIGNED_IN" = 1 ]; } || printf 'AGENT_CODEX_ACCESS_TOKEN=%q\n' "$AGENT_CODEX_ACCESS_TOKEN"
  if [ "${REQUESTS[0]:-}" = --update ]; then
    printf 'VM_UPDATE_RUNNER=%q\n' "$(cat "$SCRIPT_DIR/update-pr-runner.sh")"
    printf 'VM_UPDATE_HELPER=%q\n' "$(cat "$SCRIPT_DIR/update-pr-vm-agent.sh")"
  fi
  cat "$SCRIPT_DIR/solve-vm-session.sh"
} | "$OCI_SSH" "$VM_SSH_OUTPUT" \
  "sudo docker exec -i -u abc -e HOME=/config -w /config code-server bash -s -- $SESSION_ARGS"
