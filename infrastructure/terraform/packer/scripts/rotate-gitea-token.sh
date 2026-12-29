#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/../../../config.sh"
source "${SCRIPT_DIR}/../../../lib/ssh-secrets.sh"

GITEA_HOST="git.vigilant-broccoli.app"
GITEA_USER="iamharryliu"
GITEA_DB="/data/gitea/gitea.db"
# Port 22 is closed: SSH rides the VM's tunnel behind Access (browser login on first use).
SSH_OPTS=(-i "$HOME/.ssh/id_ed25519" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 -o "ProxyCommand=cloudflared access ssh --hostname %h")
TOKEN_PREFIX="vb-ci-"
TOKEN_NAME="${TOKEN_PREFIX}$(date +%Y%m%d%H%M%S)"
TOKEN_SCOPES="read:repository"

GITEA_SSH="ubuntu@$(cd "${SCRIPT_DIR}/../../" && terraform output -raw oci_gitea_ssh_host)"

echo "Fetching root token from Secret Manager..."
VAULT_TOKEN=$(gcloud secrets versions access latest \
  --secret=VB_VM_VAULT_ROOT_TOKEN \
  --project="${GCP_PROJECT}")

# CF Access service token — the verify curl below hits the Access-gated hostname.
CF_ID=$(gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" '
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt

vault kv get -field=GITEA_CF_ACCESS_CLIENT_ID '"${VAULT_KV_PATH}"'/secrets
' VAULT_TOKEN "$VAULT_TOKEN" 2>/dev/null | tr -d '[:space:]')
CF_SECRET=$(gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" '
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt

vault kv get -field=GITEA_CF_ACCESS_CLIENT_SECRET '"${VAULT_KV_PATH}"'/secrets
' VAULT_TOKEN "$VAULT_TOKEN" 2>/dev/null | tr -d '[:space:]')

echo "Minting new Gitea token (${TOKEN_NAME}, scopes: ${TOKEN_SCOPES})..."
NEW_TOKEN=$(ssh "${SSH_OPTS[@]}" "$GITEA_SSH" \
  "sudo docker exec -u git gitea gitea admin user generate-access-token -u ${GITEA_USER} -t ${TOKEN_NAME} --scopes ${TOKEN_SCOPES} --raw" | tr -d '[:space:]')

if [ -z "$NEW_TOKEN" ]; then
  echo "ERROR: Failed to mint new Gitea token"
  exit 1
fi

echo "Verifying new token..."
if ! curl -sf -o /dev/null \
  -H "CF-Access-Client-Id: ${CF_ID}" \
  -H "CF-Access-Client-Secret: ${CF_SECRET}" \
  -H "Authorization: token ${NEW_TOKEN}" \
  "https://${GITEA_HOST}/api/v1/repos/${GITEA_USER}/journal"; then
  echo "ERROR: New token failed verification; old tokens left untouched"
  exit 1
fi

echo "Updating Vault with new token..."
gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" '
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt

vault kv patch '"${VAULT_KV_PATH}"'/secrets GITEA_TOKEN="$NEW_TOKEN"
' VAULT_TOKEN "$VAULT_TOKEN" NEW_TOKEN "$NEW_TOKEN"

echo "Revoking previous ${TOKEN_PREFIX}* tokens..."
ssh "${SSH_OPTS[@]}" "$GITEA_SSH" \
  "sudo docker exec -u git gitea sqlite3 ${GITEA_DB} \"DELETE FROM access_token WHERE name LIKE '${TOKEN_PREFIX}%' AND name != '${TOKEN_NAME}'\""

UNMANAGED=$(ssh "${SSH_OPTS[@]}" "$GITEA_SSH" \
  "sudo docker exec -u git gitea sqlite3 ${GITEA_DB} \"SELECT name FROM access_token WHERE name NOT LIKE '${TOKEN_PREFIX}%'\"")
if [ -n "$UNMANAGED" ]; then
  echo "⚠ Unmanaged Gitea tokens left in place (review in Gitea UI → Settings → Applications): ${UNMANAGED}"
fi

echo "✓ Gitea token rotated successfully"
