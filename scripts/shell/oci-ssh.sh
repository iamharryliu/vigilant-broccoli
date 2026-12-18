#!/bin/bash
# SSH into a VM by terraform output name: ./oci-ssh.sh <output_name> [command]
# An output ending in `_ssh_host` is a hostname on the VM's Cloudflare tunnel
# (port 22 closed): connect through `cloudflared access ssh`, which opens a
# browser for the Access login on first use. Any other output is a public IP.
# VMs are replaceable and OCI recycles IPs, so on the IP path a stale
# known_hosts entry is detected (stored key no longer offered by the host) and
# removed before connecting. ssh-keyscan cannot go through the tunnel, so a
# replaced tunnel VM clears its entry in its `<vm>:replace` script instead.
set -e

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUTPUT_NAME="$1"
HOST=$(cd "$REPO_ROOT/infrastructure/terraform" && terraform output -raw "$OUTPUT_NAME")
shift

SSH_OPTS=()
if [[ "$OUTPUT_NAME" == *_ssh_host ]]; then
  command -v cloudflared >/dev/null || {
    echo "cloudflared not found; run \`mise install\` from the repo root." >&2
    exit 1
  }
  SSH_OPTS=(-o "ProxyCommand=cloudflared access ssh --hostname %h")
else
  STORED_KEYS=$(ssh-keygen -F "$HOST" | grep -v '^#' || true)
  SCANNED_KEYS=$(ssh-keyscan "$HOST" 2>/dev/null || true)
  if [ -n "$STORED_KEYS" ] && [ -n "$SCANNED_KEYS" ]; then
    MATCH=false
    while IFS= read -r stored; do
      key=$(echo "$stored" | cut -d' ' -f2-)
      if echo "$SCANNED_KEYS" | grep -qF "$key"; then
        MATCH=true
      fi
    done <<<"$STORED_KEYS"
    if [ "$MATCH" = false ]; then
      echo "Host key changed for $HOST (VM replaced or IP recycled) — removing stale known_hosts entry."
      ssh-keygen -R "$HOST"
    fi
  fi
fi

# A pseudo-terminal only for an interactive caller; with piped stdin (a streamed
# script or token) -t only makes ssh warn that it cannot allocate one.
TTY_FLAG=-T
[ ! -t 0 ] || TTY_FLAG=-t
exec ssh "$TTY_FLAG" -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=accept-new "${SSH_OPTS[@]}" ubuntu@"$HOST" "$@"
