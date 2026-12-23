#!/bin/bash
set -euo pipefail

# Replaces the Terraform-generated credentials that no VM's cloud-init reads,
# so no instance is rebuilt, then syncs Vault and redeploys their deploy-time
# consumers. Replacing deletes the old credential at once: bucket-service, the
# calendar and the managers' Gitea features fail until the redeploys finish.
# The Vault tunnel token is left out on purpose: rotating it cuts the tunnel the
# rest of this run reaches Vault through.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/../../.." && pwd)"

ADDRESSES=(
  cloudflare_account_token.backup_r2
  cloudflare_account_token.tunnel_check
  cloudflare_zero_trust_access_service_token.code_server_ci
  cloudflare_zero_trust_access_service_token.code_server_ssh_ci
  cloudflare_zero_trust_access_service_token.gitea_ci
  cloudflare_zero_trust_access_service_token.gitea_ssh_ci
  cloudflare_zero_trust_access_service_token.rabbitmq_ssh_ci
  cloudflare_zero_trust_access_service_token.vault_ci
  google_service_account_key.gcs_manager
  google_service_account_key.google_calendar_manager
  random_password.nx_cache_read_token
  random_password.nx_cache_write_token
)

eval "$("${SCRIPT_DIR}/load-vault-tf-env.sh")"

REPLACE_ARGS=()
for address in "${ADDRESSES[@]}"; do
  REPLACE_ARGS+=("-replace=${address}")
done

# Interactive on purpose: review that the plan replaces only these addresses.
terraform -chdir="${SCRIPT_DIR}/.." apply "${REPLACE_ARGS[@]}"

"${SCRIPT_DIR}/post-apply.sh"

# Runs under PM2 on this machine, so no CI deploy reaches it.
(cd "$REPO_DIR" && pnpm deploy:local-manager)

# A dispatched deploy.yml redeploys every app with a deploy target, and each
# deploy reads Vault, which moves bucket-service and mobile-manager-next onto
# the new credentials. secret-rotation:all sets SKIP_APP_REDEPLOY because its
# ci-rotate-secrets run ends with the same staging-then-production deploy.
if [ "${SKIP_APP_REDEPLOY:-}" = "1" ]; then
  echo "✓ Rotated ${#ADDRESSES[@]} Terraform-managed credentials; apps redeploy with ci-rotate-secrets"
  exit 0
fi

dispatch_deploy() {
  local environment=$1 since run_id
  since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  gh workflow run deploy.yml --ref main -f environment="$environment"
  for _ in $(seq 1 12); do
    run_id=$(gh run list --workflow deploy.yml --event workflow_dispatch --limit 5 \
      --json databaseId,createdAt --jq "[.[] | select(.createdAt >= \"$since\")][0].databaseId // empty")
    [ -n "$run_id" ] && break
    sleep 5
  done
  if [ -z "$run_id" ]; then
    echo "ERROR: could not find the ${environment} deploy run; check the Actions tab" >&2
    exit 1
  fi
  echo "Waiting for the ${environment} deploy: $(gh run view "$run_id" --json url --jq .url)"
  gh run watch "$run_id" --exit-status > /dev/null
}

# Production only after staging succeeds, as on a normal release.
dispatch_deploy staging
dispatch_deploy production

echo "✓ Rotated ${#ADDRESSES[@]} Terraform-managed credentials and redeployed every app"
