#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../../.." && pwd)"
source "${SCRIPT_DIR}/../../../config.sh"
source "${SCRIPT_DIR}/../../../lib/ssh-secrets.sh"

echo "Fetching root token from Secret Manager..."
VAULT_TOKEN=$(gcloud secrets versions access latest \
  --secret=VB_VM_VAULT_ROOT_TOKEN \
  --project="${GCP_PROJECT}")

# Only this script's own tokens: the org also holds the log shipper's read-only
# token (rotate-fly-log-shipper-token.sh) and Fly-managed ones, and revoking
# those silently breaks their consumers.
TOKEN_NAME="vb-deploy-token"

echo "Capturing currently active ${TOKEN_NAME} IDs..."
OLD_TOKEN_IDS=$(fly tokens list --scope org --org personal | awk -F'│' -v name="$TOKEN_NAME" '
NR > 1 && NF >= 5 {
  id = $1; tname = $2; revoked = $5
  gsub(/[[:space:]]/, "", id); gsub(/[[:space:]]/, "", tname); gsub(/[[:space:]]/, "", revoked)
  if (id != "" && tname == name && revoked == "") print id
}')
echo "Found $(echo "$OLD_TOKEN_IDS" | grep -c . || true) active ${TOKEN_NAME} token(s)"

echo "Creating new Fly.io organization token..."
NEW_TOKEN=$(fly tokens create org -n "$TOKEN_NAME" -o personal 2>&1 | grep -o 'fm2_[^ ]*' | head -1)

if [ -z "$NEW_TOKEN" ]; then
  echo "ERROR: Failed to create new Fly.io token"
  exit 1
fi

echo "Verifying new token..."
if ! fly apps list --access-token "$NEW_TOKEN" > /dev/null; then
  echo "ERROR: New token failed verification; old tokens left untouched"
  exit 1
fi

echo "Updating Vault with new token..."
gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" '
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt

vault kv patch '"${VAULT_KV_PATH}"'/secrets FLY_API_TOKEN="$NEW_TOKEN"
' VAULT_TOKEN "$VAULT_TOKEN" NEW_TOKEN "$NEW_TOKEN"

echo "Revoking previous tokens..."
for TOKEN_ID in $OLD_TOKEN_IDS; do
  echo "Revoking token (ID: $TOKEN_ID)..."
  fly tokens revoke "$TOKEN_ID"
done

echo "✓ Fly.io token rotated successfully"

# The shipper's read-only token is deliberately left out of the revoke above, so
# rotating it here keeps `secret-rotation:flyio` alone from ever leaving the
# shipper on a stale token. The deploy token is already in Vault at this point.
echo "Rotating the log shipper's read-only token..."
if ! (cd "$REPO_ROOT" && pnpm secret-rotation:fly-log-shipper); then
  echo "ERROR: deploy token rotated, but the log shipper rotation failed; rerun pnpm secret-rotation:fly-log-shipper"
  exit 1
fi
