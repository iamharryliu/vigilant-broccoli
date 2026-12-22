#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/../../config.sh"
source "${SCRIPT_DIR}/../../lib/ssh-secrets.sh"
source "${SCRIPT_DIR}/../../lib/tunnel-ssh.sh"
source "${SCRIPT_DIR}/../../lib/oci-local-config.sh"

TERRAFORM_DIR="$SCRIPT_DIR/../"
WG_CONF="/opt/homebrew/etc/wireguard/vb.conf"

NEW_IP=$(cd "$TERRAFORM_DIR" && terraform output -raw gcp_vm_external_ip)
CURRENT_IP=$(grep 'Endpoint' "$WG_CONF" | sed 's/.*= \(.*\):.*/\1/')

RABBITMQ_RECOVERY_COMMAND="pnpm secret-rotation:rabbitmq"

# rabbitmq_accepts_password SSH_OPTS SSH_HOST USER PASSWORD
rabbitmq_accepts_password() {
  tunnel_ssh_secrets "$1" "ubuntu@$2" \
    'sudo timeout 30 docker exec rabbitmq rabbitmqctl authenticate_user '"$3"' "$RABBITMQ_PASSWORD"' \
    RABBITMQ_PASSWORD "$4" >/dev/null 2>&1
}

# A broker rebuild (replaced oci_core_instance.rabbitmq) boots with Terraform's
# password while Vault and the Fly consumers keep the last rotated one, and
# every consumer is then refused. So check Vault's value against the broker and
# converge when it is rejected. Converging runs the rotation script rather than
# patching Vault back to the Terraform password: the rotation already verifies
# the new password on the broker, patches Vault and pushes it to every
# consumer, so there is one push path instead of a second copy here.
# converge_rabbitmq_password READY SSH_OPTS SSH_HOST USER TF_PASSWORD VAULT_TOKEN
converge_rabbitmq_password() {
  local ready="$1" ssh_opts="$2" ssh_host="$3" user="$4" tf_password="$5" vault_token="$6"

  if [ "$ready" != true ]; then
    echo "ERROR: RabbitMQ broker not reachable through ${ssh_host}, so its password could not be checked against Vault." >&2
    echo "Once the broker is up, rerun pnpm tf:post-apply, or run ${RABBITMQ_RECOVERY_COMMAND} to reset the broker, Vault and every consumer." >&2
    exit 1
  fi

  local vault_conn_str vault_password
  vault_conn_str=$(gcloud_ssh_secrets "${VM_NAME}" "${GCP_ZONE}" '
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt
vault kv get -field=RABBITMQ_CONNECTION_STRING kv/secrets
' VAULT_TOKEN "$vault_token" 2>/dev/null | tail -n 1) || true
  # amqps://USER:PASSWORD@HOST:PORT
  vault_password="${vault_conn_str#amqps://*:}"
  vault_password="${vault_password%@*}"
  if [ -z "$vault_conn_str" ] || [ "$vault_password" = "$vault_conn_str" ]; then
    echo "ERROR: could not read RABBITMQ_CONNECTION_STRING from Vault to check it against the broker." >&2
    echo "Run ${RABBITMQ_RECOVERY_COMMAND} to reset the broker, Vault and every consumer." >&2
    exit 1
  fi

  if rabbitmq_accepts_password "$ssh_opts" "$ssh_host" "$user" "$vault_password"; then
    echo "✓ Broker accepts Vault's RABBITMQ_CONNECTION_STRING"
    return 0
  fi

  if rabbitmq_accepts_password "$ssh_opts" "$ssh_host" "$user" "$tf_password"; then
    echo "Broker accepts the Terraform password but rejects Vault's (rebuilt broker) — rotating to converge broker, Vault and consumers..."
  else
    echo "Broker rejects both Vault's and the Terraform password — rotating to converge broker, Vault and consumers..."
  fi
  # The rotation's CI mode keys off VAULT_ADDR; this is always a local run.
  if ! env -u VAULT_ADDR "${SCRIPT_DIR}/../packer/scripts/rotate-rabbitmq-password.sh"; then
    echo "ERROR: RabbitMQ rotation failed; consumers may still be refused with ACCESS_REFUSED. Fix the error above, then run ${RABBITMQ_RECOVERY_COMMAND}." >&2
    exit 1
  fi
}

sync_secrets_to_vault() {
  echo "Syncing secrets to Vault..."

  local vm_name="${VM_NAME}"
  local vm_zone="${GCP_ZONE}"

  cd "$TERRAFORM_DIR"
  local state_json
  state_json=$(terraform state pull)

  local ca_cert
  local rabbitmq_ssh_host
  local rabbitmq_ssh_cf_access_client_id
  local rabbitmq_ssh_cf_access_client_secret
  local rabbitmq_user
  local rabbitmq_password
  local gcs_sa_credentials
  local google_calendar_sa_credentials
  local code_server_password
  local ci_ssh_private_key
  local ci_ssh_public_key
  local gitea_cf_access_client_id
  local gitea_cf_access_client_secret
  local gitea_ip
  local gitea_ssh_cf_access_client_id
  local gitea_ssh_cf_access_client_secret
  local gitea_ssh_host
  local code_server_cf_access_client_id
  local code_server_cf_access_client_secret
  local code_server_ip
  local code_server_ssh_cf_access_client_id
  local code_server_ssh_cf_access_client_secret
  local code_server_ssh_host
  local nx_cache_write_token
  local nx_cache_read_token
  local loki_push_password

  ca_cert=$(echo "$state_json" | jq -r '.resources[] | select(.type == "tls_self_signed_cert" and .name == "rabbitmq_ca") | .instances[0].attributes.cert_pem' 2>/dev/null || echo "")
  rabbitmq_ssh_host=$(terraform output -raw oci_vm_ssh_host 2>/dev/null || echo "")
  rabbitmq_ssh_cf_access_client_id=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "rabbitmq_ssh_ci") | .instances[0].attributes.client_id // empty' 2>/dev/null || echo "")
  rabbitmq_ssh_cf_access_client_secret=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "rabbitmq_ssh_ci") | .instances[0].attributes.client_secret // empty' 2>/dev/null || echo "")
  rabbitmq_user=$(echo "$state_json" | jq -r '.variables.rabbitmq_user.value // "admin"' 2>/dev/null)
  rabbitmq_password=$(echo "$state_json" | jq -r '.resources[] | select(.type == "random_password" and .name == "rabbitmq_password") | .instances[0].attributes.result' 2>/dev/null || echo "")
  gcs_sa_credentials=$(echo "$state_json" | jq -r '.resources[] | select(.type == "google_service_account_key" and .name == "gcs_manager") | .instances[0].attributes.private_key' 2>/dev/null || echo "")
  google_calendar_sa_credentials=$(echo "$state_json" | jq -r '.resources[] | select(.type == "google_service_account_key" and .name == "google_calendar_manager") | .instances[0].attributes.private_key' 2>/dev/null || echo "")
  code_server_password=$(echo "$state_json" | jq -r '.resources[] | select(.type == "random_password" and .name == "code_server_password") | .instances[0].attributes.result' 2>/dev/null || echo "")
  ci_ssh_private_key=$(echo "$state_json" | jq -r '.resources[] | select(.type == "tls_private_key" and .name == "oci_vm_ci_ssh") | .instances[0].attributes.private_key_openssh' 2>/dev/null || echo "")
  ci_ssh_public_key=$(echo "$state_json" | jq -r '.resources[] | select(.type == "tls_private_key" and .name == "oci_vm_ci_ssh") | .instances[0].attributes.public_key_openssh' 2>/dev/null || echo "")
  gitea_cf_access_client_id=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "gitea_ci") | .instances[0].attributes.client_id' 2>/dev/null || echo "")
  gitea_cf_access_client_secret=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "gitea_ci") | .instances[0].attributes.client_secret' 2>/dev/null || echo "")
  gitea_ip=$(echo "$state_json" | jq -r '.resources[] | select(.type == "oci_core_instance" and .name == "gitea") | .instances[0].attributes.public_ip' 2>/dev/null || echo "")
  gitea_ssh_cf_access_client_id=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "gitea_ssh_ci") | .instances[0].attributes.client_id' 2>/dev/null || echo "")
  gitea_ssh_cf_access_client_secret=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "gitea_ssh_ci") | .instances[0].attributes.client_secret' 2>/dev/null || echo "")
  gitea_ssh_host=$(echo "$state_json" | jq -r '.outputs.oci_gitea_ssh_host.value // empty' 2>/dev/null || echo "")
  code_server_cf_access_client_id=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "code_server_ci") | .instances[0].attributes.client_id' 2>/dev/null || echo "")
  code_server_cf_access_client_secret=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "code_server_ci") | .instances[0].attributes.client_secret' 2>/dev/null || echo "")
  code_server_ip=$(echo "$state_json" | jq -r '.resources[] | select(.type == "oci_core_instance" and .name == "code_server") | .instances[0].attributes.public_ip' 2>/dev/null || echo "")
  code_server_ssh_cf_access_client_id=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "code_server_ssh_ci") | .instances[0].attributes.client_id' 2>/dev/null || echo "")
  code_server_ssh_cf_access_client_secret=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_zero_trust_access_service_token" and .name == "code_server_ssh_ci") | .instances[0].attributes.client_secret' 2>/dev/null || echo "")
  code_server_ssh_host=$(echo "$state_json" | jq -r '.outputs.oci_code_server_ssh_host.value // empty' 2>/dev/null || echo "")
  nx_cache_write_token=$(echo "$state_json" | jq -r '.resources[] | select(.type == "random_password" and .name == "nx_cache_write_token") | .instances[0].attributes.result' 2>/dev/null || echo "")
  nx_cache_read_token=$(echo "$state_json" | jq -r '.resources[] | select(.type == "random_password" and .name == "nx_cache_read_token") | .instances[0].attributes.result' 2>/dev/null || echo "")
  loki_push_password=$(echo "$state_json" | jq -r '.resources[] | select(.type == "random_password" and .name == "loki_push_password") | .instances[0].attributes.result' 2>/dev/null || echo "")
  backup_r2_token_id=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_account_token" and .name == "backup_r2") | .instances[0].attributes.id // empty' 2>/dev/null || echo "")
  backup_r2_token_value=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_account_token" and .name == "backup_r2") | .instances[0].attributes.value // empty' 2>/dev/null || echo "")
  tunnel_check_token=$(echo "$state_json" | jq -r '.resources[] | select(.type == "cloudflare_account_token" and .name == "tunnel_check") | .instances[0].attributes.value // empty' 2>/dev/null || echo "")

  if [ -z "$ca_cert" ] || [ -z "$rabbitmq_ssh_host" ] || [ -z "$rabbitmq_user" ] || [ -z "$rabbitmq_password" ] || [ -z "$gcs_sa_credentials" ] || [ -z "$google_calendar_sa_credentials" ] || [ -z "$code_server_password" ] || [ -z "$ci_ssh_private_key" ] || [ -z "$gitea_cf_access_client_id" ] || [ -z "$gitea_cf_access_client_secret" ] || [ -z "$gitea_ip" ] || [ -z "$gitea_ssh_cf_access_client_id" ] || [ -z "$gitea_ssh_cf_access_client_secret" ] || [ -z "$gitea_ssh_host" ] || [ -z "$code_server_cf_access_client_id" ] || [ -z "$code_server_cf_access_client_secret" ] || [ -z "$code_server_ip" ] || [ -z "$code_server_ssh_cf_access_client_id" ] || [ -z "$code_server_ssh_cf_access_client_secret" ] || [ -z "$code_server_ssh_host" ]; then
    echo "Warning: Some secrets not found in Terraform state. Skipping Vault sync."
    return
  fi

  local vault_token
  vault_token=$(gcloud secrets versions access latest --secret="VB_VM_VAULT_ROOT_TOKEN" 2>/dev/null || echo "")

  if [ -z "$vault_token" ]; then
    echo "Warning: Vault root token not found in GCP Secret Manager. Skipping Vault sync."
    return
  fi

  # Use the DNS name (not the raw IP) so the connection string matches the
  # broker cert's SAN and stays consistent with rotate-rabbitmq-password.sh —
  # otherwise this sync silently flips Vault to the IP form and breaks the
  # curl-based mgmt/health checks that verify TLS against SNI 'rabbitmq'.
  local rabbitmq_host="socket.vigilant-broccoli.app"
  local conn_str="amqps://${rabbitmq_user}:${rabbitmq_password}@${rabbitmq_host}:5671"

  # RABBITMQ_CONNECTION_STRING has two authoritative sources at different times:
  # a fresh VM boots with Terraform's random_password (cloud-init), while
  # rotate-rabbitmq-password.sh sets a new password out-of-band and updates
  # Vault and every Fly consumer. So the Vault sync below writes the Terraform
  # password only on first-run seed; afterwards converge_rabbitmq_password
  # checks Vault's value against the broker and rotates when they disagree.
  # Keepalives plus a remote `timeout` on each rabbitmqctl call: a probe once
  # hung for over ten minutes.
  local rmq_ssh_opts="-i $HOME/.ssh/id_ed25519 -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 -o ServerAliveInterval=10 -o ServerAliveCountMax=3"
  # SSH rides the VM's Cloudflare tunnel (port 22 is closed). A replaced VM
  # presents a new host key under the same hostname and ssh-keyscan cannot go
  # through the tunnel, so drop the entry; the tunnel already authenticates
  # the origin.
  ssh-keygen -R "$rabbitmq_ssh_host" >/dev/null 2>&1 || true
  tunnel_ssh_login "$rabbitmq_ssh_host" || echo "Warning: Cloudflare Access login for ${rabbitmq_ssh_host} failed — the socket-server VM steps below will fail."
  # Wait for the broker to be up before probing — on a VM rebuild the container
  # may still be starting, and a premature probe would falsely conclude the
  # Terraform password is stale and skip the (needed) Vault sync. cloudflared
  # starts with the broker, so the tunnel (and SSH) appears only once cloud-init
  # reaches Compose, minutes after boot; until then attempts fail fast at the
  # Cloudflare edge.
  local rmq_ready=false
  echo "Waiting for the RabbitMQ broker through ${rabbitmq_ssh_host} (up to 10m on a fresh VM)..."
  for i in $(seq 1 60); do
    if tunnel_ssh $rmq_ssh_opts "ubuntu@${rabbitmq_ssh_host}" "sudo timeout 30 docker exec rabbitmq rabbitmqctl status" >/dev/null 2>&1; then
      rmq_ready=true
      break
    fi
    sleep 10
  done

  # nx-cache tokens aren't in the required-secrets guard above (they're
  # unrelated to VM bootstrap) so they can legitimately be absent — e.g.
  # before cloudflare-nx-cache.tf has ever been applied. ssh-secrets.sh
  # aborts the whole remote script on any empty secret value, so each arg
  # (and its matching NAME/VALUE pair below) must be omitted entirely rather
  # than passed as an empty string.
  #
  # The read token deliberately does NOT go into kv/secrets (-> kv/data/secrets)
  # alongside the write token: ci-pr-check.yml (pull_request-triggered, so
  # reachable by anyone who gets a PR check to run) reads it from the
  # isolated kv/ci-pr-check path instead, via github-actions-pr-check-role,
  # whose policy can only read that one path — not the whole secret store.
  local nx_cache_write_patch_arg=""
  if [ -n "$nx_cache_write_token" ]; then
    nx_cache_write_patch_arg='NX_CACHE_WRITE_TOKEN="$NX_CACHE_WRITE_TOKEN"'
  fi

  # Same optional treatment as the nx-cache tokens: absent until
  # aws-grafana.tf has been applied. Consumed by `pnpm logs:shipper:deploy`.
  local loki_push_patch_arg=""
  if [ -n "$loki_push_password" ]; then
    loki_push_patch_arg='LOKI_PUSH_PASSWORD="$LOKI_PUSH_PASSWORD"'
  fi

  # R2's S3 API takes the API token id as the access key id and the SHA-256
  # hex of the token value as the secret. Optional like the nx-cache tokens:
  # absent until the backup R2 token in main.tf has been applied.
  # ci-rotate-secrets SSHes to the socket-server VM through its tunnel with
  # this Access service token. Optional like the nx-cache tokens: absent
  # until oci.tf's rabbitmq_ssh_ci has been applied.
  local rabbitmq_ssh_cf_patch_arg=""
  if [ -n "$rabbitmq_ssh_cf_access_client_id" ] && [ -n "$rabbitmq_ssh_cf_access_client_secret" ]; then
    rabbitmq_ssh_cf_patch_arg='RABBITMQ_SSH_CF_ACCESS_CLIENT_ID="$RABBITMQ_SSH_CF_ACCESS_CLIENT_ID" RABBITMQ_SSH_CF_ACCESS_CLIENT_SECRET="$RABBITMQ_SSH_CF_ACCESS_CLIENT_SECRET"'
  fi

  local backup_r2_patch_arg="" backup_r2_secret_access_key=""
  if [ -n "$backup_r2_token_id" ] && [ -n "$backup_r2_token_value" ]; then
    backup_r2_secret_access_key=$(printf '%s' "$backup_r2_token_value" | sha256sum | cut -d' ' -f1)
    backup_r2_patch_arg='BACKUP_R2_ACCESS_KEY_ID="$BACKUP_R2_ACCESS_KEY_ID" BACKUP_R2_SECRET_ACCESS_KEY="$BACKUP_R2_SECRET_ACCESS_KEY"'
  fi

  # Optional like the nx-cache tokens: absent until main.tf's tunnel_check
  # token has been applied. Read by cron-check-cloudflare-tunnels.
  local tunnel_check_patch_arg=""
  if [ -n "$tunnel_check_token" ]; then
    tunnel_check_patch_arg='CLOUDFLARE_TUNNEL_CHECK_API_TOKEN="$CLOUDFLARE_TUNNEL_CHECK_API_TOKEN"'
  fi

  local nx_cache_read_put_cmd=""
  if [ -n "$nx_cache_read_token" ]; then
    nx_cache_read_put_cmd='vault kv put kv/ci-pr-check NX_CACHE_READ_TOKEN="$NX_CACHE_READ_TOKEN"'
  fi

  local ca_cert_b64=$(echo "$ca_cert" | base64 -w 0)
  # Trailing newline is required — $(...) strips it, and OpenSSH/libcrypto reject a key without it.
  local ci_ssh_key_b64=$(printf '%s\n' "$ci_ssh_private_key" | base64 -w 0)
  local socket_server_url="https://socket.vigilant-broccoli.app"

  # Everything below is sent to the remote shell as literal (single-quoted)
  # text — no local variable ever gets embedded into the command string.
  # Actual values are decoded from stdin by gcloud_ssh_secrets before this
  # script body runs, so they never appear in `ps`/`/proc/*/cmdline`.
  local vault_script='
export VAULT_ADDR=https://127.0.0.1:8200
export VAULT_CACERT=/etc/vault/tls/vault.crt

if vault kv get kv/secrets >/dev/null 2>&1; then
  vault kv patch kv/secrets \
    RABBITMQ_CA_CERT="$CA_CERT_B64" \
    GOOGLE_GCS_SA_CREDENTIALS="$GCS_SA_CREDENTIALS" \
    GOOGLE_CALENDAR_SA_CREDENTIALS="$GOOGLE_CALENDAR_SA_CREDENTIALS" \
    CODE_SERVER_PASSWORD="$CODE_SERVER_PASSWORD" \
    SOCKET_SERVER_URL="$SOCKET_SERVER_URL" \
    OCI_VM_SSH_KEY="$CI_SSH_KEY_B64" \
    GITEA_CF_ACCESS_CLIENT_ID="$GITEA_CF_ACCESS_CLIENT_ID" \
    GITEA_CF_ACCESS_CLIENT_SECRET="$GITEA_CF_ACCESS_CLIENT_SECRET" \
    GITEA_VM_IP="$GITEA_IP" \
    GITEA_SSH_CF_ACCESS_CLIENT_ID="$GITEA_SSH_CF_ACCESS_CLIENT_ID" \
    GITEA_SSH_CF_ACCESS_CLIENT_SECRET="$GITEA_SSH_CF_ACCESS_CLIENT_SECRET" \
    GITEA_SSH_HOST="$GITEA_SSH_HOST" \
    CODE_SERVER_CF_ACCESS_CLIENT_ID="$CODE_SERVER_CF_ACCESS_CLIENT_ID" \
    CODE_SERVER_CF_ACCESS_CLIENT_SECRET="$CODE_SERVER_CF_ACCESS_CLIENT_SECRET" \
    CODE_SERVER_VM_IP="$CODE_SERVER_IP" \
    CODE_SERVER_SSH_CF_ACCESS_CLIENT_ID="$CODE_SERVER_SSH_CF_ACCESS_CLIENT_ID" \
    CODE_SERVER_SSH_CF_ACCESS_CLIENT_SECRET="$CODE_SERVER_SSH_CF_ACCESS_CLIENT_SECRET" \
    CODE_SERVER_SSH_HOST="$CODE_SERVER_SSH_HOST" \
    '"${nx_cache_write_patch_arg}"' \
    '"${loki_push_patch_arg}"' \
    '"${backup_r2_patch_arg}"' \
    '"${rabbitmq_ssh_cf_patch_arg}"' \
    '"${tunnel_check_patch_arg}"'
else
  vault kv put kv/secrets \
    RABBITMQ_CA_CERT="$CA_CERT_B64" \
    RABBITMQ_CONNECTION_STRING="$RMQ_CONN_STR" \
    GOOGLE_GCS_SA_CREDENTIALS="$GCS_SA_CREDENTIALS" \
    GOOGLE_CALENDAR_SA_CREDENTIALS="$GOOGLE_CALENDAR_SA_CREDENTIALS" \
    CODE_SERVER_PASSWORD="$CODE_SERVER_PASSWORD" \
    SOCKET_SERVER_URL="$SOCKET_SERVER_URL" \
    OCI_VM_SSH_KEY="$CI_SSH_KEY_B64" \
    GITEA_CF_ACCESS_CLIENT_ID="$GITEA_CF_ACCESS_CLIENT_ID" \
    GITEA_CF_ACCESS_CLIENT_SECRET="$GITEA_CF_ACCESS_CLIENT_SECRET" \
    GITEA_VM_IP="$GITEA_IP" \
    GITEA_SSH_CF_ACCESS_CLIENT_ID="$GITEA_SSH_CF_ACCESS_CLIENT_ID" \
    GITEA_SSH_CF_ACCESS_CLIENT_SECRET="$GITEA_SSH_CF_ACCESS_CLIENT_SECRET" \
    GITEA_SSH_HOST="$GITEA_SSH_HOST" \
    CODE_SERVER_CF_ACCESS_CLIENT_ID="$CODE_SERVER_CF_ACCESS_CLIENT_ID" \
    CODE_SERVER_CF_ACCESS_CLIENT_SECRET="$CODE_SERVER_CF_ACCESS_CLIENT_SECRET" \
    CODE_SERVER_VM_IP="$CODE_SERVER_IP" \
    CODE_SERVER_SSH_CF_ACCESS_CLIENT_ID="$CODE_SERVER_SSH_CF_ACCESS_CLIENT_ID" \
    CODE_SERVER_SSH_CF_ACCESS_CLIENT_SECRET="$CODE_SERVER_SSH_CF_ACCESS_CLIENT_SECRET" \
    CODE_SERVER_SSH_HOST="$CODE_SERVER_SSH_HOST" \
    '"${nx_cache_write_patch_arg}"' \
    '"${loki_push_patch_arg}"' \
    '"${backup_r2_patch_arg}"' \
    '"${rabbitmq_ssh_cf_patch_arg}"' \
    '"${tunnel_check_patch_arg}"'
fi

'"${nx_cache_read_put_cmd}"'

# deploy-preview.yml can only read kv/data/deploy-preview, so the two
# Cloudflare Pages credentials it needs are mirrored there. Read back out of
# kv/secrets rather than passed in from Terraform state: this token is created
# by hand in the Cloudflare dashboard, so kv/secrets is the only source, and a
# rotation needs nothing but a tf:post-apply re-run.
CF_PREVIEW_ACCOUNT_ID=$(vault kv get -field=CLOUDFLARE_ACCOUNT_ID kv/secrets 2>/dev/null || true)
CF_PREVIEW_API_TOKEN=$(vault kv get -field=CLOUDFLARE_API_TOKEN_VB_DEPLOY_NX_APPS kv/secrets 2>/dev/null || true)
if [ -n "$CF_PREVIEW_ACCOUNT_ID" ] && [ -n "$CF_PREVIEW_API_TOKEN" ]; then
  vault kv put kv/deploy-preview \
    CLOUDFLARE_ACCOUNT_ID="$CF_PREVIEW_ACCOUNT_ID" \
    CLOUDFLARE_API_TOKEN_VB_DEPLOY_NX_APPS="$CF_PREVIEW_API_TOKEN"
  echo "Mirrored Cloudflare Pages credentials to kv/data/deploy-preview"
else
  echo "Warning: CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN_VB_DEPLOY_NX_APPS missing from kv/data/secrets - kv/data/deploy-preview left unchanged, branch previews will fail to deploy."
fi

echo "Secrets synced to Vault"
'

  # _secrets_prelude aborts the whole remote script on any empty value, so
  # each pair is only appended when that token actually exists — independent
  # of each other, since they now go to two different Vault paths.
  local nx_cache_secret_args=()
  if [ -n "$nx_cache_write_token" ]; then
    nx_cache_secret_args+=(NX_CACHE_WRITE_TOKEN "$nx_cache_write_token")
  fi
  if [ -n "$nx_cache_read_token" ]; then
    nx_cache_secret_args+=(NX_CACHE_READ_TOKEN "$nx_cache_read_token")
  fi

  local loki_push_secret_args=()
  if [ -n "$loki_push_password" ]; then
    loki_push_secret_args+=(LOKI_PUSH_PASSWORD "$loki_push_password")
  fi

  local rabbitmq_ssh_cf_secret_args=()
  if [ -n "$rabbitmq_ssh_cf_patch_arg" ]; then
    rabbitmq_ssh_cf_secret_args+=(RABBITMQ_SSH_CF_ACCESS_CLIENT_ID "$rabbitmq_ssh_cf_access_client_id" RABBITMQ_SSH_CF_ACCESS_CLIENT_SECRET "$rabbitmq_ssh_cf_access_client_secret")
  fi

  local backup_r2_secret_args=()
  if [ -n "$backup_r2_patch_arg" ]; then
    backup_r2_secret_args+=(BACKUP_R2_ACCESS_KEY_ID "$backup_r2_token_id" BACKUP_R2_SECRET_ACCESS_KEY "$backup_r2_secret_access_key")
  fi

  local tunnel_check_secret_args=()
  if [ -n "$tunnel_check_token" ]; then
    tunnel_check_secret_args+=(CLOUDFLARE_TUNNEL_CHECK_API_TOKEN "$tunnel_check_token")
  fi

  gcloud_ssh_secrets "${vm_name}" "${vm_zone}" "$vault_script" \
    VAULT_TOKEN "$vault_token" \
    CA_CERT_B64 "$ca_cert_b64" \
    RMQ_CONN_STR "$conn_str" \
    GCS_SA_CREDENTIALS "$gcs_sa_credentials" \
    GOOGLE_CALENDAR_SA_CREDENTIALS "$google_calendar_sa_credentials" \
    CODE_SERVER_PASSWORD "$code_server_password" \
    SOCKET_SERVER_URL "$socket_server_url" \
    CI_SSH_KEY_B64 "$ci_ssh_key_b64" \
    GITEA_CF_ACCESS_CLIENT_ID "$gitea_cf_access_client_id" \
    GITEA_CF_ACCESS_CLIENT_SECRET "$gitea_cf_access_client_secret" \
    GITEA_IP "$gitea_ip" \
    GITEA_SSH_CF_ACCESS_CLIENT_ID "$gitea_ssh_cf_access_client_id" \
    GITEA_SSH_CF_ACCESS_CLIENT_SECRET "$gitea_ssh_cf_access_client_secret" \
    GITEA_SSH_HOST "$gitea_ssh_host" \
    CODE_SERVER_CF_ACCESS_CLIENT_ID "$code_server_cf_access_client_id" \
    CODE_SERVER_CF_ACCESS_CLIENT_SECRET "$code_server_cf_access_client_secret" \
    CODE_SERVER_IP "$code_server_ip" \
    CODE_SERVER_SSH_CF_ACCESS_CLIENT_ID "$code_server_ssh_cf_access_client_id" \
    CODE_SERVER_SSH_CF_ACCESS_CLIENT_SECRET "$code_server_ssh_cf_access_client_secret" \
    CODE_SERVER_SSH_HOST "$code_server_ssh_host" \
    "${nx_cache_secret_args[@]}" \
    "${loki_push_secret_args[@]}" \
    "${backup_r2_secret_args[@]}" \
    "${rabbitmq_ssh_cf_secret_args[@]}" \
    "${tunnel_check_secret_args[@]}"
  echo "✓ Synced RABBITMQ_CA_CERT, GOOGLE_GCS_SA_CREDENTIALS, GOOGLE_CALENDAR_SA_CREDENTIALS, CODE_SERVER_PASSWORD, SOCKET_SERVER_URL, OCI_VM_SSH_KEY, GITEA_CF_ACCESS_CLIENT_ID, GITEA_CF_ACCESS_CLIENT_SECRET, GITEA_VM_IP, GITEA_SSH_CF_ACCESS_CLIENT_ID, GITEA_SSH_CF_ACCESS_CLIENT_SECRET, GITEA_SSH_HOST, CODE_SERVER_CF_ACCESS_CLIENT_ID, CODE_SERVER_CF_ACCESS_CLIENT_SECRET, CODE_SERVER_VM_IP, CODE_SERVER_SSH_CF_ACCESS_CLIENT_ID, CODE_SERVER_SSH_CF_ACCESS_CLIENT_SECRET, CODE_SERVER_SSH_HOST to kv/data/secrets (RABBITMQ_CONNECTION_STRING only on first-run seed, then converged below; SHARED_APP_TOKEN is Vault-owned via rotate-secrets)"
  if [ -n "$nx_cache_write_token" ]; then
    echo "✓ Synced NX_CACHE_WRITE_TOKEN to kv/data/secrets"
  else
    echo "Warning: NX_CACHE_WRITE_TOKEN not found in Terraform state — apply cloudflare-nx-cache.tf, then rerun pnpm tf:post-apply."
  fi
  if [ -n "$loki_push_password" ]; then
    echo "✓ Synced LOKI_PUSH_PASSWORD to kv/data/secrets"
  else
    echo "Warning: LOKI_PUSH_PASSWORD not found in Terraform state — apply aws-grafana.tf, then rerun pnpm tf:post-apply."
  fi
  if [ -n "$backup_r2_patch_arg" ]; then
    echo "✓ Synced BACKUP_R2_ACCESS_KEY_ID, BACKUP_R2_SECRET_ACCESS_KEY to kv/data/secrets"
  else
    echo "Warning: cloudflare_account_token.backup_r2 not found in Terraform state — apply main.tf's backup R2 token, then rerun pnpm tf:post-apply. cron-backup's R2 copy fails until then."
  fi
  if [ -n "$rabbitmq_ssh_cf_patch_arg" ]; then
    echo "✓ Synced RABBITMQ_SSH_CF_ACCESS_CLIENT_ID, RABBITMQ_SSH_CF_ACCESS_CLIENT_SECRET to kv/data/secrets"
  else
    echo "Warning: cloudflare_zero_trust_access_service_token.rabbitmq_ssh_ci not found in Terraform state — apply oci.tf, then rerun pnpm tf:post-apply. ci-rotate-secrets cannot SSH to the socket-server VM until then."
  fi
  if [ -n "$tunnel_check_token" ]; then
    echo "✓ Synced CLOUDFLARE_TUNNEL_CHECK_API_TOKEN to kv/data/secrets"
  else
    echo "Warning: cloudflare_account_token.tunnel_check not found in Terraform state — apply main.tf's tunnel check token, then rerun pnpm tf:post-apply. cron-check-cloudflare-tunnels fails until then."
  fi
  if [ -n "$nx_cache_read_token" ]; then
    echo "✓ Synced NX_CACHE_READ_TOKEN to kv/data/ci-pr-check (isolated path for github-actions-pr-check-role)"
  else
    echo "Warning: NX_CACHE_READ_TOKEN not found in Terraform state — apply cloudflare-nx-cache.tf, then rerun pnpm tf:post-apply."
  fi

  echo "Ensuring CI SSH key on socket-server VM (${rabbitmq_ssh_host})..."
  tunnel_ssh $rmq_ssh_opts "ubuntu@${rabbitmq_ssh_host}" \
    "grep -qF '${ci_ssh_public_key}' ~/.ssh/authorized_keys 2>/dev/null || echo '${ci_ssh_public_key}' >> ~/.ssh/authorized_keys" \
    && echo "✓ CI SSH key authorized on socket-server VM" \
    || echo "Warning: could not install CI SSH key on ${rabbitmq_ssh_host} — rerun pnpm tf:post-apply"

  # Port 22 is closed: through the VM's tunnel behind Access (browser login on
  # first use). A replaced VM keeps the hostname but not the host key, and
  # ssh-keyscan cannot reach it through the tunnel, so the entry is dropped.
  echo "Ensuring CI SSH key on gitea VM (${gitea_ssh_host})..."
  ssh-keygen -R "$gitea_ssh_host" >/dev/null 2>&1 || true
  tunnel_ssh_login "$gitea_ssh_host" || echo "Warning: Cloudflare Access login for ${gitea_ssh_host} failed — the gitea VM step below will fail."
  tunnel_ssh $rmq_ssh_opts "ubuntu@${gitea_ssh_host}" \
    "grep -qF '${ci_ssh_public_key}' ~/.ssh/authorized_keys 2>/dev/null || echo '${ci_ssh_public_key}' >> ~/.ssh/authorized_keys" \
    && echo "✓ CI SSH key authorized on gitea VM" \
    || echo "Warning: could not install CI SSH key on ${gitea_ssh_host} — rerun pnpm tf:post-apply"

  converge_rabbitmq_password "$rmq_ready" "$rmq_ssh_opts" "$rabbitmq_ssh_host" "$rabbitmq_user" "$rabbitmq_password" "$vault_token"
}

sync_socket_server() {
  "${SCRIPT_DIR}/../packer/scripts/sync-socket-server-token.sh"

  echo "Verifying socket server health..."
  for i in $(seq 1 30); do
    if curl -s --max-time 5 https://socket.vigilant-broccoli.app/health 2>/dev/null | grep -q ok; then
      echo "✓ https://socket.vigilant-broccoli.app/health"
      return 0
    fi
    sleep 10
  done
  echo "Socket server health check failed" >&2
  return 1
}

# Unrelated to the GCP VM this script otherwise targets — runs regardless of
# whether its IP changed. Reads the map straight from Terraform state rather
# than hardcoding the app list here, so a new entry in
# cloudflare-vercel-apps.tf's production or staging map needs no matching
# edit to this script.
sync_vercel_domains() {
  echo "Syncing Vercel domains..."

  local environment subdomains_json output_name
  local nx_workspace_dir="${SCRIPT_DIR}/../../../projects/nx-workspace"
  for environment in production staging; do
    output_name="vercel_app_subdomains"
    if [ "$environment" = "staging" ]; then
      output_name="staging_vercel_app_subdomains"
    fi
    subdomains_json=$(cd "$TERRAFORM_DIR" && terraform output -json "$output_name" 2>/dev/null || echo "")
    if [ -z "$subdomains_json" ] || [ "$subdomains_json" = "null" ]; then
      continue
    fi
    while IFS=$'\t' read -r key domain; do
      [ -z "$key" ] && continue
      (cd "$nx_workspace_dir" && NODE_EXTRA_CA_CERTS=./scripts/vault-ca.crt npx tsx scripts/vercel-domains.ts add "${environment}-${key}" "${domain}")
    done < <(echo "$subdomains_json" | jq -r 'to_entries[] | "\(.key)\t\(.value)"')
  done
}

sync_vercel_domains

if [ "$NEW_IP" = "$CURRENT_IP" ]; then
  # Run post-init even when the VM IP is unchanged (the common case): it
  # re-asserts Vault's mounts and JWT auth config idempotently, so a change to
  # them is not skipped on a normal `tf:apply`. The JWT roles and policies are
  # applied afterwards by `pnpm tf:vault:apply`, the last step of `tf:apply`.
  npm run gcp:vm:post-init
  sync_secrets_to_vault
  sync_oci_config_from_vault
  sync_socket_server
  exit 0
fi

echo "VM IP changed ($CURRENT_IP -> $NEW_IP). Running post-apply steps..."

echo "Step 1/4: Waiting for VM SSH to become available..."
until gcloud compute ssh "${VM_NAME}" \
  --zone="${GCP_ZONE}" \
  --tunnel-through-iap \
  --command="exit 0" \
  --ssh-flag="-o ConnectTimeout=5" \
  --quiet 2>/dev/null; do
  echo "  SSH not ready, retrying in 10s..."
  sleep 10
done
echo "  SSH ready."

echo "Step 2/4: Running vault post-init..."
npm run gcp:vm:post-init

echo "Step 3/4: Syncing secrets to Vault..."
sync_secrets_to_vault
sync_oci_config_from_vault

echo "Step 4/4: Regenerating vault cert + updating WireGuard endpoint..."
npm run gcp:vm:regen-cert

sync_socket_server

echo "Post-apply complete."
