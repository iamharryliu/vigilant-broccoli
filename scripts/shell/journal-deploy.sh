#!/bin/bash
# Build journal-md and ship the bundle plus the snapshot script to seafile-vm, then run a sync.
# The data volume holds both, so a VM replacement keeps them; re-run only when the app changes.
set -euo pipefail
export NX_TUI=false

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SSH="$REPO_ROOT/scripts/shell/oci-ssh.sh"
J=/mnt/seafile-data/journal

pnpm --dir "$REPO_ROOT/projects/nx-workspace" exec nx run journal-md:build

# snapshot/ is the sync timer's; a stale hashed asset only wastes space, so clear the rest first.
"$SSH" aws_seafile_public_ip "sudo find $J/site -mindepth 1 -maxdepth 1 ! -name snapshot -exec rm -rf {} +"
tar -C "$REPO_ROOT/projects/nx-workspace/dist/journal-md" -cz . |
  "$SSH" aws_seafile_public_ip "sudo tar -xz --no-same-owner -C $J/site"
"$SSH" aws_seafile_public_ip "sudo tee $J/bin/build-docs-snapshot.mjs >/dev/null" \
  <"$REPO_ROOT/projects/nx-workspace/scripts/build-docs-snapshot.mjs"
"$SSH" aws_seafile_public_ip 'sudo systemctl start journal-sync.service; sudo journalctl -u journal-sync.service -n 20 --no-pager'
