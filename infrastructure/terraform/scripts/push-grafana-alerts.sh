#!/bin/bash
# Syncs grafana-alerting/*.yml onto grafana-vm's persistent data volume, which
# cloud-init-grafana.yaml mounts at /etc/grafana/provisioning/alerting, then
# asks Grafana to reload alerting provisioning. The reload is the validation:
# Grafana rejects a malformed file and curl -f fails the push. Unlike
# dashboards, removing a rule's file does not delete the rule; add a
# `deleteRules` entry instead. Rerun after `pnpm grafana:replace` only if the
# data volume was also lost.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
ALERTING_DIR="$REPO_ROOT/infrastructure/terraform/grafana-alerting"
REMOTE_DIR=/mnt/observability/grafana/alerting
# Grafana's container uid, matching the chown in cloud-init-grafana.yaml.
GRAFANA_UID=472

SSH="$REPO_ROOT/scripts/shell/oci-ssh.sh"
"$SSH" aws_grafana_ssh_host 'cloud-init status --wait >/dev/null || true'

# Replace the files in place rather than swapping the directory as the
# dashboards push does: REMOTE_DIR is itself a bind-mount source, and the
# container would keep seeing a swapped-out directory. Grafana reads it only at
# startup and on the reload below, so there is no half-written window.
# curl runs inside the grafana container (no published port) with the admin
# credentials from its environment, so they never leave the VM; \$ defers
# expansion to the container's shell.
(cd "$ALERTING_DIR" && COPYFILE_DISABLE=1 tar --no-xattrs -cf - ./*.yml) |
  "$SSH" aws_grafana_ssh_host "
    set -e
    findmnt -M /mnt/observability >/dev/null || { echo 'Data volume not mounted on grafana-vm' >&2; exit 1; }
    sudo mkdir -p $REMOTE_DIR
    sudo find $REMOTE_DIR -mindepth 1 -delete
    sudo tar -C $REMOTE_DIR -xf -
    sudo chown -R $GRAFANA_UID:$GRAFANA_UID $REMOTE_DIR
    sudo docker exec grafana sh -c 'curl -fsS -m 30 -X POST -u \"\$GF_SECURITY_ADMIN_USER:\$GF_SECURITY_ADMIN_PASSWORD\" http://localhost:3000/api/admin/provisioning/alerting/reload' >/dev/null
  "

echo "✓ Pushed $(ls "$ALERTING_DIR"/*.yml | wc -l | tr -d ' ') alert rule files to grafana-vm and reloaded alerting provisioning."
