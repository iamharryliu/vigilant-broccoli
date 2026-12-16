#!/bin/bash
# Upserts the Fly Prometheus data source in grafana-vm's Grafana through its
# HTTP API. It is not a cloud-init provisioning file: that would put the Fly
# token in user_data and replace the VM on every rotation. Grafana's sqlite db
# lives on the persistent data volume, so the data source survives
# `pnpm grafana:replace`; rerun only after rotating the token or losing the
# volume. Run through `pnpm grafana:datasources:push`, which sets
# FLY_METRICS_TOKEN from Vault.
set -euo pipefail

: "${FLY_METRICS_TOKEN:?FLY_METRICS_TOKEN is not set; run via pnpm grafana:datasources:push}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
TERRAFORM_DIR="$REPO_ROOT/infrastructure/terraform"
FLY_ORG=personal
DATASOURCE_UID=fly-prometheus
# Grafana publishes no host port, so curl runs in a throwaway container that
# shares the grafana container's network namespace.
CURL_IMAGE=curlimages/curl:8.11.1

ADMIN_PASSWORD=$(cd "$TERRAFORM_DIR" && terraform state pull |
  jq -r '.resources[] | select(.type == "random_password" and .name == "grafana_admin_password") | .instances[0].attributes.result')

BODY=$(jq -n --arg uid "$DATASOURCE_UID" --arg url "https://api.fly.io/prometheus/$FLY_ORG/" --arg token "FlyV1 $FLY_METRICS_TOKEN" '{
  name: "Fly Prometheus",
  uid: $uid,
  type: "prometheus",
  access: "proxy",
  url: $url,
  jsonData: { httpHeaderName1: "Authorization", httpMethod: "GET" },
  secureJsonData: { httpHeaderValue1: $token }
}')

"$REPO_ROOT/scripts/shell/oci-ssh.sh" aws_grafana_public_ip 'cloud-init status --wait >/dev/null || true'

IP=$(cd "$TERRAFORM_DIR" && terraform output -raw aws_grafana_public_ip)
# The body carries the token and the admin password is a credential too, so both
# travel on stdin (password first line) rather than in any argv, local or remote.
# curl reads the login from a temp config file mounted into the container; it is
# world-readable because the image's curl user is not root, and is removed on exit.
{ printf '%s\n' "$ADMIN_PASSWORD"; printf '%s' "$BODY"; } |
  ssh -T -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=accept-new "ubuntu@$IP" "
    set -e
    IFS= read -r password
    body=\$(cat)
    curl_config=\$(umask 077 && mktemp)
    trap 'rm -f \"\$curl_config\"' EXIT
    printf 'user = \"admin:%s\"\n' \"\$password\" > \"\$curl_config\"
    sudo chmod 644 \"\$curl_config\"
    grafana_api() {
      sudo docker run --rm -i --network container:grafana -v \"\$curl_config\":/curl.conf:ro $CURL_IMAGE -sS -K /curl.conf -H 'Content-Type: application/json' \"\$@\"
    }
    status=\$(grafana_api -o /dev/null -w '%{http_code}' http://localhost:3000/api/datasources/uid/$DATASOURCE_UID </dev/null)
    if [ \"\$status\" = 200 ]; then
      printf '%s' \"\$body\" | grafana_api -f -X PUT --data-binary @- http://localhost:3000/api/datasources/uid/$DATASOURCE_UID >/dev/null
    else
      printf '%s' \"\$body\" | grafana_api -f -X POST --data-binary @- http://localhost:3000/api/datasources >/dev/null
    fi
    grafana_api -f -o /dev/null http://localhost:3000/api/datasources/uid/$DATASOURCE_UID/health </dev/null
  "

echo "✓ Fly Prometheus data source ($DATASOURCE_UID) is in Grafana and passes its health check."
