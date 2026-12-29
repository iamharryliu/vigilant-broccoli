#!/bin/bash
# Rebuild a VM's Compose stack and its named volumes, except cloudflared:
# ./vm-compose-reset.sh <terraform_output> <compose_dir>
# On a tunnel-only VM the SSH session rides cloudflared, so `docker compose down`
# would cut the session before `up -d` ran and leave the VM unreachable.
# Bind-mounted data on the VM's data disk is untouched, as with `down -v`.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUTPUT_NAME="$1"
COMPOSE_DIR="$2"

exec "$REPO_ROOT/scripts/shell/oci-ssh.sh" "$OUTPUT_NAME" "set -euo pipefail
cd $(printf '%q' "$COMPOSE_DIR")
PROJECT=\$(sudo docker compose config | sed -n 's/^name: //p')
SERVICES=\$(sudo docker compose config --services | grep -vx cloudflared)
sudo docker compose rm --stop --force --volumes \$SERVICES
VOLUMES=\$(sudo docker volume ls -q --filter label=com.docker.compose.project=\$PROJECT)
[ -z \"\$VOLUMES\" ] || sudo docker volume rm \$VOLUMES
sudo docker compose up -d"
