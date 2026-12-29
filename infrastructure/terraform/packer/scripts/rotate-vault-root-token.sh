#!/bin/bash
set -euo pipefail

# Kept out of secret-rotation:all: every other script reads this token, so a
# half-finished run would break them all. The old token is revoked only after
# the new one is in Secret Manager and verified against Vault.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/../../../config.sh"
source "${SCRIPT_DIR}/../../../lib/ssh-secrets.sh"

SECRET_NAME="VB_VM_VAULT_ROOT_TOKEN"
VAULT_ENV='
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt
'

echo "Fetching current root token from Secret Manager..."
OLD_TOKEN=$(gcloud secrets versions access latest \
  --secret="${SECRET_NAME}" \
  --project="${GCP_PROJECT}")
OLD_VERSION=$(gcloud secrets versions describe latest \
  --secret="${SECRET_NAME}" \
  --project="${GCP_PROJECT}" \
  --format='value(name)')
OLD_VERSION="${OLD_VERSION##*/}"

# Orphan, so revoking the old token (its would-be parent) does not revoke it.
echo "Creating new orphan root token..."
NEW_TOKEN=$(gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" "${VAULT_ENV}"'
vault token create -orphan -policy=root \
  -display-name="root-$(date -u +%Y-%m-%d)" -field=token
' VAULT_TOKEN "$OLD_TOKEN" | grep -oE '^hvs\.[A-Za-z0-9_-]+$' | tail -1 || true)

if [ -z "$NEW_TOKEN" ]; then
  echo "ERROR: Vault did not return a token; nothing changed"
  exit 1
fi

revoke_new_token() {
  gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" "${VAULT_ENV}"'
vault token revoke -self
' VAULT_TOKEN "$NEW_TOKEN" || echo "WARNING: could not revoke the unused new token; revoke it by accessor from the Vault UI"
}

echo "Adding new token to Secret Manager..."
if ! printf '%s' "$NEW_TOKEN" | gcloud secrets versions add "${SECRET_NAME}" \
  --data-file=- --project="${GCP_PROJECT}" > /dev/null; then
  echo "ERROR: Secret Manager update failed; revoking the unused new token"
  revoke_new_token
  exit 1
fi

echo "Verifying new token..."
STORED_TOKEN=$(gcloud secrets versions access latest \
  --secret="${SECRET_NAME}" \
  --project="${GCP_PROJECT}")
if [ "$STORED_TOKEN" != "$NEW_TOKEN" ] || ! gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" "${VAULT_ENV}"'
vault token lookup -format=json | jq -e ".data.policies | index(\"root\")" > /dev/null
' VAULT_TOKEN "$NEW_TOKEN"; then
  echo "ERROR: new token failed verification. Secret Manager's latest version holds it,"
  echo "but the old token (version ${OLD_VERSION}) is still valid and was not revoked."
  exit 1
fi

# -self keeps the old token out of the remote process's argv.
echo "Revoking previous root token..."
gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" "${VAULT_ENV}"'
vault token revoke -self
' VAULT_TOKEN "$OLD_TOKEN"

echo "Disabling Secret Manager version ${OLD_VERSION}..."
gcloud secrets versions disable "${OLD_VERSION}" \
  --secret="${SECRET_NAME}" \
  --project="${GCP_PROJECT}" > /dev/null

echo "✓ Vault root token rotated; restart any long-running process that cached the old one"
