#!/bin/bash
# Generates Alloy's blackbox probe targets from .upptimerc.yml, the registry of
# public URLs, and syncs them onto grafana-vm's persistent data volume, where
# Alloy's discovery.file picks them up without a restart. Rerun after editing
# .upptimerc.yml; `--dry-run` prints the targets without connecting.
#   expectedStatusCodes [302]  Access/Vercel-gated UI: module http_302 (no
#                              redirect following, 302 is success).
#   otherwise                  module http_2xx.
# The name prefix (staging/production/demo) becomes the dashboard group.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
TERRAFORM_DIR="$REPO_ROOT/infrastructure/terraform"
CONFIG="$REPO_ROOT/.upptimerc.yml"
REMOTE_DIR=/mnt/observability/alloy/probes
# Fly machines auto-suspend when idle, so these hosts get the slow probe
# cadence in cloud-init-grafana.yaml's Alloy config (custom-domain Fly hosts
# match warm-fly.sh's list).
FLY_HOST_RE='^https://([a-z0-9-]+\.fly\.dev|(staging-)?api\.vigilant-broccoli\.app)/'

# Same line-oriented parse as .github/scripts/verify-staging.sh: the file's
# sites entries are flat `name`/`url`/`expectedStatusCodes` keys.
TARGETS=$(awk '
  function flush() { if (name != "") print name "\t" url "\t" expected }
  /^sites:/ { in_sites=1; next }
  /^[^ ]/ { if (in_sites) { flush(); name="" } in_sites=0 }
  !in_sites { next }
  /^  - name:/ { flush(); name=$3; url=""; expected=""; next }
  /^    url:/ { url=$2 }
  /^    expectedStatusCodes:/ { gsub(/[^0-9,]/, "", $2); expected=$2 }
  END { if (in_sites) flush() }
' "$CONFIG" | jq -R -s --arg fly "$FLY_HOST_RE" '
  split("\n") | map(select(length > 0) | split("\t")) | map({
    targets: [.[1]],
    labels: {
      name: .[0],
      probe: .[0],
      group: (.[0] | split("-")[0]),
      module: (if .[2] == "302" then "http_302" else "http_2xx" end),
      cadence: (if (.[1] | test($fly)) then "slow" else "fast" end)
    }
  })
')

COUNT=$(jq length <<<"$TARGETS")
[ "$COUNT" -gt 0 ] || { echo "No sites parsed from $CONFIG" >&2; exit 1; }

if [ "${1:-}" = "--dry-run" ]; then
  echo "$TARGETS"
  exit 0
fi

"$REPO_ROOT/scripts/shell/oci-ssh.sh" aws_grafana_public_ip 'cloud-init status --wait >/dev/null || true'

IP=$(cd "$TERRAFORM_DIR" && terraform output -raw aws_grafana_public_ip)
# Write beside the live file and rename, so discovery.file never reads a
# half-written list and drops every probe for a cycle.
printf '%s\n' "$TARGETS" |
  ssh -T -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=accept-new "ubuntu@$IP" "
    set -e
    findmnt -M /mnt/observability >/dev/null || { echo 'Data volume not mounted on grafana-vm' >&2; exit 1; }
    sudo mkdir -p $REMOTE_DIR
    sudo tee $REMOTE_DIR/.upptime.json.new >/dev/null
    sudo mv $REMOTE_DIR/.upptime.json.new $REMOTE_DIR/upptime.json
  "

echo "✓ Pushed $COUNT probe targets to grafana-vm; Alloy reloads them within 5 minutes."
