#!/bin/bash
# Writes fly-log-shipper's secrets onto grafana-vm's persistent data volume and
# recreates only fly-6pn and fly-log-shipper. They are not in cloud-init, so
# the WireGuard key and Fly token stay out of user_data and a rotation never
# replaces the VM; the files survive `pnpm grafana:replace`, so rerun only
# after rotating either secret or losing the volume. Run through
# `pnpm grafana:log-shipper:push`, which sets both variables from Vault.
#
# FLY_LOG_SHIPPER_WIREGUARD_CONFIG is the base64 of the peer config from
# `flyctl wireguard create personal yyz grafana-vm-log-shipper` (see
# docs/infrastructure/secret-management.md).
set -euo pipefail

: "${FLY_LOG_SHIPPER_ACCESS_TOKEN:?FLY_LOG_SHIPPER_ACCESS_TOKEN is not set; run via pnpm grafana:log-shipper:push}"
: "${FLY_LOG_SHIPPER_WIREGUARD_CONFIG:?FLY_LOG_SHIPPER_WIREGUARD_CONFIG is not set in Vault; create the WireGuard peer first (docs/infrastructure/secret-management.md)}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
SSH="$REPO_ROOT/scripts/shell/oci-ssh.sh"
COMPOSE_FILE=/opt/observability/docker-compose.yml
# A crash-looping Vector (a rejected token exits 78) restarts within this window.
SETTLE_SECS=60

WG_CONFIG=$(printf '%s' "$FLY_LOG_SHIPPER_WIREGUARD_CONFIG" | base64 -d)
# The org's 6PN prefix (fdaa:0:1234 from `DNS = fdaa:0:1234::3`): Fly's NATS
# answers on <prefix>::3, the same address as the peer's DNS server.
NETWORK=$(printf '%s\n' "$WG_CONFIG" | sed -n 's/^DNS *= *\(fdaa:[0-9a-f:]*\)::3 *$/\1/p' | head -1)
if [ -z "$NETWORK" ]; then
  echo "push-grafana-log-shipper: no 'DNS = fdaa:...::3' line in FLY_LOG_SHIPPER_WIREGUARD_CONFIG; is it the base64 of a flyctl wireguard config?" >&2
  exit 1
fi

"$SSH" aws_grafana_ssh_host 'cloud-init status --wait >/dev/null || true'

# Secrets travel on stdin as base64 lines, never in any argv, local or remote.
{
  printf '%s' "$FLY_LOG_SHIPPER_ACCESS_TOKEN" | base64 | tr -d '\n'
  echo
  printf '%s\n' "$NETWORK"
  printf '%s' "$FLY_LOG_SHIPPER_WIREGUARD_CONFIG" | tr -d '\n'
  echo
} | "$SSH" aws_grafana_ssh_host "
    set -e
    IFS= read -r token_b64
    IFS= read -r network
    IFS= read -r wg_b64
    write_secret() {
      sudo sh -c 'umask 077 && cat > \"\$1\"' sh \"\$1\"
    }
    sudo install -d -m 700 /mnt/observability/fly-log-shipper /mnt/observability/fly-6pn
    printf '%s' \"\$token_b64\" | base64 -d | write_secret /mnt/observability/fly-log-shipper/access-token
    printf '%s\n' \"\$network\" | write_secret /mnt/observability/fly-log-shipper/network
    printf '%s' \"\$wg_b64\" | base64 -d | write_secret /mnt/observability/fly-6pn/fly6pn.conf
    sudo docker compose -f $COMPOSE_FILE up -d --no-deps --force-recreate fly-6pn fly-log-shipper
  "

echo "Waiting ${SETTLE_SECS}s to confirm the tunnel and Vector stay up..."
sleep "$SETTLE_SECS"

"$SSH" aws_grafana_ssh_host "
    set -e
    for c in fly-6pn fly-log-shipper; do
      state=\$(sudo docker inspect -f '{{.State.Running}} {{.RestartCount}}' \"\$c\")
      if [ \"\$state\" != 'true 0' ]; then
        echo \"push-grafana-log-shipper: \$c is not steadily running (running, restarts: \$state); check sudo docker logs \$c (an Authorization Violation means the token was rejected)\" >&2
        exit 1
      fi
    done
    handshake=\$(sudo docker exec fly-6pn wg show fly6pn latest-handshakes | awk '{print \$2}')
    if [ \"\${handshake:-0}\" -eq 0 ]; then
      echo 'push-grafana-log-shipper: fly-6pn has no WireGuard handshake with the Fly gateway; check sudo docker logs fly-6pn and that the peer still exists (flyctl wireguard list personal)' >&2
      exit 1
    fi
  "

echo "✓ fly-log-shipper is running on grafana-vm over the Fly 6PN tunnel. Within 5 minutes the health log (pnpm grafana:ssh, then tail -1 /var/log/observability-health.log) shows nats_ok=1."
