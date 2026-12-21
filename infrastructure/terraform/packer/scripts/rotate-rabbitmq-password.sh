#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/../../../config.sh"
source "${SCRIPT_DIR}/../../../lib/ssh-secrets.sh"
source "${SCRIPT_DIR}/../../../lib/tunnel-ssh.sh"

RABBITMQ_USER="admin"
RABBITMQ_HOST="socket.vigilant-broccoli.app"
# The VM's SSH hostname on its Cloudflare tunnel (port 22 is closed); matches
# var.rabbitmq_ssh_domain, which CI cannot read without terraform output.
RABBITMQ_SSH_HOST="ssh-queue.vigilant-broccoli.app"
FLY_APPS=("staging-vb-email-service" "staging-email-subscription-service")

# CI mode (VAULT_ADDR set by the rotate-secrets workflow): the VM is reached
# through its tunnel with the RABBITMQ_SSH_CF_ACCESS_CLIENT_* service token and
# OCI_VM_SSH_KEY (base64) from the Vault import, Vault is patched through the
# Cloudflare Access tunnel. Local mode: personal SSH key, terraform output for
# the SSH hostname, a browser Access login, gcloud + IAP for Vault.
if [ -z "$VAULT_ADDR" ]; then
  echo "Fetching root token from Secret Manager..."
  VAULT_TOKEN=$(gcloud secrets versions access latest \
    --secret=VB_VM_VAULT_ROOT_TOKEN \
    --project="${GCP_PROJECT}")

  RABBITMQ_SSH_TARGET=$(cd "${SCRIPT_DIR}/../../" && terraform output -raw oci_vm_ssh_host)
  SSH_KEY_FILE="$HOME/.ssh/id_ed25519"
else
  if [ -z "$OCI_VM_SSH_KEY" ]; then
    echo "ERROR: OCI_VM_SSH_KEY not available" >&2
    exit 1
  fi
  if [ -z "$TUNNEL_SERVICE_TOKEN_ID" ] || [ -z "$TUNNEL_SERVICE_TOKEN_SECRET" ]; then
    echo "ERROR: TUNNEL_SERVICE_TOKEN_ID/SECRET (RABBITMQ_SSH_CF_ACCESS_CLIENT_*) not available" >&2
    exit 1
  fi

  RABBITMQ_SSH_TARGET="$RABBITMQ_SSH_HOST"
  SSH_KEY_FILE=$(mktemp)
  trap 'rm -f "$SSH_KEY_FILE"' EXIT
  # Trailing newline is required — OpenSSH/libcrypto reject a key without it,
  # which makes every ssh below fail silently and the readiness loop hang.
  { printf '%s' "$OCI_VM_SSH_KEY" | base64 -d; echo; } > "$SSH_KEY_FILE"
  chmod 600 "$SSH_KEY_FILE"
fi

SSH_OPTS="-i $SSH_KEY_FILE -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10"
RABBITMQ_SSH="ubuntu@${RABBITMQ_SSH_TARGET}"

NEW_PASSWORD=$(openssl rand -hex 24)

tunnel_ssh_login "$RABBITMQ_SSH_TARGET"

echo "Setting new password on RabbitMQ VM (${RABBITMQ_SSH_TARGET})..."
tunnel_ssh_secrets "$SSH_OPTS" "$RABBITMQ_SSH" '
sudo sed -i "s/RABBITMQ_DEFAULT_PASS: .*/RABBITMQ_DEFAULT_PASS: $NEW_PASSWORD/" /opt/rabbitmq/docker-compose.yml
sudo docker compose -f /opt/rabbitmq/docker-compose.yml up -d
' NEW_PASSWORD "$NEW_PASSWORD"

# Connection string always uses the broker's DNS name (RABBITMQ_SSH_TARGET is
# only the SSH tunnel hostname) so it matches the broker cert's SAN and stays
# consistent with post-apply.sh — otherwise Vault drifts to a host the
# TLS-verifying CI checks reject.
NEW_CONNECTION_STRING="amqps://${RABBITMQ_USER}:${NEW_PASSWORD}@${RABBITMQ_HOST}:5671"

echo "Waiting for RabbitMQ to finish starting..."
READY=false
for i in $(seq 1 30); do
  if tunnel_ssh $SSH_OPTS "$RABBITMQ_SSH" "sudo docker exec rabbitmq rabbitmqctl status" >/dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 2
done

if [ "$READY" != true ]; then
  echo "ERROR: RabbitMQ did not come up after container recreate; old password left in Vault"
  exit 1
fi

echo "Verifying new credentials..."
if ! tunnel_ssh_secrets "$SSH_OPTS" "$RABBITMQ_SSH" \
  'sudo docker exec rabbitmq rabbitmqctl authenticate_user '"${RABBITMQ_USER}"' "$NEW_PASSWORD"' \
  NEW_PASSWORD "$NEW_PASSWORD" >/dev/null; then
  echo "ERROR: New password failed verification; old password left in Vault"
  exit 1
fi

echo "Updating Vault with new connection string..."
if [ -z "$VAULT_ADDR" ]; then
  gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" '
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt

vault kv patch '"${VAULT_KV_PATH}"'/secrets RABBITMQ_CONNECTION_STRING="$NEW_CONNECTION_STRING"
' VAULT_TOKEN "$VAULT_TOKEN" NEW_CONNECTION_STRING "$NEW_CONNECTION_STRING"
else
  curl -sf -o /dev/null \
    -H "CF-Access-Client-Id: ${CF_ACCESS_CLIENT_ID}" \
    -H "CF-Access-Client-Secret: ${CF_ACCESS_CLIENT_SECRET}" \
    -H "X-Vault-Token: ${VAULT_TOKEN}" \
    -X PATCH -H "Content-Type: application/merge-patch+json" \
    -d "{\"data\":{\"RABBITMQ_CONNECTION_STRING\":\"${NEW_CONNECTION_STRING}\"}}" \
    "${VAULT_ADDR}/v1/${VAULT_KV_PATH}/data/secrets"
fi

for FLY_APP in "${FLY_APPS[@]}"; do
  echo "Pushing new connection string to ${FLY_APP} (rolling restart)..."
  printf 'RABBITMQ_CONNECTION_STRING=%s\n' "${NEW_CONNECTION_STRING}" | flyctl secrets import --app "${FLY_APP}"
done

echo "✓ RabbitMQ password rotated successfully"
