#!/bin/bash
set -e

# Mints a read-only Gitea token for the journal-reader user, which can see only
# the journal repo, and stores it in Vault as GITEA_JOURNAL_TOKEN. Creates the
# user and grants it read on the repo when missing. Never calls terraform: the
# Gitea VM's tunnel SSH hostname comes from Vault's GITEA_SSH_HOST, so this
# works while Terraform is down.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/../../../config.sh"
source "${SCRIPT_DIR}/../../../lib/ssh-secrets.sh"

GITEA_HOST="git.vigilant-broccoli.app"
GITEA_OWNER="iamharryliu"
GITEA_REPO="journal"
READER_USER="journal-reader"
READER_EMAIL="${READER_USER}@${GITEA_HOST}"
GITEA_DB="/data/gitea/gitea.db"
# Port 22 is closed: SSH rides the VM's tunnel behind Access (browser login on first use).
SSH_OPTS=(-i "$HOME/.ssh/id_ed25519" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 -o "ProxyCommand=cloudflared access ssh --hostname %h")
TOKEN_PREFIX="vb-journal-"
TOKEN_NAME="${TOKEN_PREFIX}$(date +%Y%m%d%H%M%S)"
TOKEN_SCOPES="read:repository"
GRANT_TOKEN_NAME="vb-grant-$(date +%Y%m%d%H%M%S)"

VAULT_SH='
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt
'

vault_get() {
  gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" "${VAULT_SH}
vault kv get -field=$1 ${VAULT_KV_PATH}/secrets" VAULT_TOKEN "$VAULT_TOKEN" 2>/dev/null | tr -d '[:space:]'
}

echo "Fetching root token from Secret Manager..."
VAULT_TOKEN=$(gcloud secrets versions access latest \
  --secret=VB_VM_VAULT_ROOT_TOKEN \
  --project="${GCP_PROJECT}")

echo "Reading Gitea connection details from Vault..."
CF_ID=$(vault_get GITEA_CF_ACCESS_CLIENT_ID)
CF_SECRET=$(vault_get GITEA_CF_ACCESS_CLIENT_SECRET)
GITEA_SSH_HOST=$(vault_get GITEA_SSH_HOST)
if [ -z "$CF_ID" ] || [ -z "$CF_SECRET" ] || [ -z "$GITEA_SSH_HOST" ]; then
  echo "ERROR: GITEA_CF_ACCESS_CLIENT_ID, GITEA_CF_ACCESS_CLIENT_SECRET or GITEA_SSH_HOST missing from Vault"
  exit 1
fi
GITEA_SSH="ubuntu@${GITEA_SSH_HOST}"

gitea_ssh() {
  ssh "${SSH_OPTS[@]}" "$GITEA_SSH" "$@"
}

gitea_sql() {
  gitea_ssh "sudo docker exec -u git gitea sqlite3 ${GITEA_DB} \"$1\""
}

gitea_api() {
  local token="$1" method="$2" path="$3"
  shift 3
  curl -s -o /dev/null -w '%{http_code}' -X "$method" \
    -H "CF-Access-Client-Id: ${CF_ID}" \
    -H "CF-Access-Client-Secret: ${CF_SECRET}" \
    -H "Authorization: token ${token}" \
    "$@" "https://${GITEA_HOST}/api/v1${path}"
}

mint_token() {
  gitea_ssh "sudo docker exec -u git gitea gitea admin user generate-access-token -u $1 -t $2 --scopes $3 --raw" | tr -d '[:space:]'
}

if [ -z "$(gitea_sql "SELECT 1 FROM user WHERE lower_name='${READER_USER}'")" ]; then
  echo "Creating Gitea user ${READER_USER}..."
  gitea_ssh "sudo docker exec -u git gitea gitea admin user create --username ${READER_USER} --email ${READER_EMAIL} --random-password --must-change-password=false"
fi

echo "Minting new Gitea token (${TOKEN_NAME}, scopes: ${TOKEN_SCOPES})..."
NEW_TOKEN=$(mint_token "$READER_USER" "$TOKEN_NAME" "$TOKEN_SCOPES")
if [ -z "$NEW_TOKEN" ]; then
  echo "ERROR: Failed to mint new Gitea token"
  exit 1
fi

REPO_PATH="/repos/${GITEA_OWNER}/${GITEA_REPO}"
if [ "$(gitea_api "$NEW_TOKEN" GET "$REPO_PATH")" != "200" ]; then
  echo "Granting ${READER_USER} read access to ${GITEA_OWNER}/${GITEA_REPO}..."
  trap "gitea_sql \"DELETE FROM access_token WHERE name = '${GRANT_TOKEN_NAME}'\" >/dev/null" EXIT
  GRANT_TOKEN=$(mint_token "$GITEA_OWNER" "$GRANT_TOKEN_NAME" "write:repository")
  status=$(gitea_api "$GRANT_TOKEN" PUT "${REPO_PATH}/collaborators/${READER_USER}" \
    -H "Content-Type: application/json" -d '{"permission":"read"}')
  if [ "$status" != "204" ]; then
    echo "ERROR: Granting read access returned HTTP ${status}"
    exit 1
  fi
fi

echo "Verifying new token reads only ${GITEA_OWNER}/${GITEA_REPO}..."
if [ "$(gitea_api "$NEW_TOKEN" GET "$REPO_PATH")" != "200" ]; then
  echo "ERROR: New token cannot read the journal repo; old tokens left untouched"
  exit 1
fi
VISIBLE=$(curl -sf \
  -H "CF-Access-Client-Id: ${CF_ID}" \
  -H "CF-Access-Client-Secret: ${CF_SECRET}" \
  -H "Authorization: token ${NEW_TOKEN}" \
  "https://${GITEA_HOST}/api/v1/repos/search?limit=50" | jq -r '.data[] | select(.private) | .full_name')
if [ "$VISIBLE" != "${GITEA_OWNER}/${GITEA_REPO}" ]; then
  echo "ERROR: New token can see repos other than the journal: ${VISIBLE}"
  exit 1
fi

echo "Updating Vault with new token..."
gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" "${VAULT_SH}
vault kv patch ${VAULT_KV_PATH}/secrets GITEA_JOURNAL_TOKEN=\"\$NEW_TOKEN\"
" VAULT_TOKEN "$VAULT_TOKEN" NEW_TOKEN "$NEW_TOKEN" >/dev/null

echo "Revoking previous ${TOKEN_PREFIX}* tokens..."
gitea_sql "DELETE FROM access_token WHERE name LIKE '${TOKEN_PREFIX}%' AND name != '${TOKEN_NAME}'"

echo "✓ Gitea journal token rotated successfully"
