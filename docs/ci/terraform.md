# Terraform

Where infrastructure-as-code lives, how it is applied, where its state is stored, and how drift is detected.

## Table of Contents

- [Applying](#applying)
- [State backend](#state-backend)
- [Drift detection](#drift-detection)
- [State recovery](#state-recovery)
- [Restoring state from backup](#restoring-state-from-backup)
- [Migration from HCP Terraform](#migration-from-hcp-terraform)
  - [Secrets to rotate after migration](#secrets-to-rotate-after-migration)

## Applying

- Infrastructure-as-code lives in `infrastructure/terraform/`, driven by the `pnpm tf:*` scripts — resource inventory and operations in [repo-operations.md](../repo-operations.md). Never change Terraform-managed configuration in a provider dashboard or the GitHub UI — the next apply reverts it.
- `pnpm tf:*` exports provider credentials through `load-vault-tf-env.sh`, which reads live Vault `kv/data/secrets` (5s timeout) and falls back to the latest Bitwarden backup with a stderr notice when Vault is unreachable. The fallback is only as fresh as the last `backup-secrets.sh` run.
- Vault's JWT roles and `github-actions-*` policies are a separate root module, `infrastructure/terraform/vault/`, because the infrastructure root creates the VM Vault runs on and reads its own credentials from Vault. `pnpm tf:vault:plan`/`tf:vault:apply` reach Vault at `vault.vigilant-broccoli.app` with the root token and Cloudflare Access service token from GCP Secret Manager (`vault/scripts/load-vault-provider-env.sh`, no Bitwarden fallback), and `pnpm tf:apply` runs `tf:vault:apply` last, after post-apply has bootstrapped Vault. Removing a role or policy there destroys it on apply. `run-vault-post-init.sh` only bootstraps Vault (init, the `kv` and `jwt` mounts, `auth/jwt/config`), so a new VM needs `pnpm tf:vault:apply` after post-init before CI can log in.
- The Terraform CLI version lives in `mise.toml` (`terraform = "..."`), and every workflow that runs `terraform` installs it with `jdx/mise-action` (`install_args: terraform`), so unattended runs never pick up a newly published release. Both roots pin `required_version` to the same minor (`~> 1.14.0`); bump `mise.toml` and both constraints together.

## State backend

- Both roots use `backend "gcs"` in the bucket `vigilant-broccoli-tf-state` (`us-central1`, like the other GCP resources): prefix `infrastructure` for `infrastructure/terraform/` and `vault` for `infrastructure/terraform/vault/`. Each holds `default.tfstate`; Terraform runs locally, and the bucket only stores and locks state.
- The bucket is not Terraform-managed, since the infrastructure root cannot create the bucket its own state lives in. `pnpm tf:state:bootstrap` (`infrastructure/terraform/scripts/bootstrap-tf-state-bucket.sh`) creates it if missing and, on every run, reapplies uniform bucket-level access, enforced public access prevention, object versioning, a lifecycle rule deleting noncurrent versions 90 days after they are superseded, and the full bucket IAM policy. Encryption is Google-managed; CMEK is not configured.
- Reading the bucket is equivalent to reading every secret in state, so the bucket IAM policy names only the principals below and drops the default `projectEditor`/`projectViewer` grants, which would otherwise reach anything holding `roles/editor`, such as the default compute SA.

| Principal | Role | Used by |
| --- | --- | --- |
| `github-actions-tf-drift@` SA | `roles/storage.objectViewer` | `cron-terraform-drift` (plans with `-lock=false`, so it never writes) |
| `github-actions@` SA | `roles/storage.objectUser` | `manual-replace-code-server`, through the shared `GCP_SERVICE_ACCOUNT` WIF path |
| Operator (`gcloud config get-value account`, or `TF_STATE_OPERATOR`) | `roles/storage.objectAdmin` | Local `pnpm tf:*` |
| `projectOwner:vigilant-broccoli` | `roles/storage.legacyBucketOwner` | Bucket administration |

- Local runs authenticate to the bucket with Application Default Credentials (`pnpm gcp:login`); `load-vault-tf-env.sh` fails early when they are missing. `pnpm tf:init`/`tf:vault:init` need them too. CI uses the credentials that `google-github-actions/auth` writes inside the `vault-secrets` action; no GitHub Actions repo secret is involved.
- Locking uses a `default.tflock` object next to the state. After an interrupted run, `pnpm tf:unlock <lock-id>` (the ID is printed in the lock error) releases the infrastructure lock; for Vault, run `terraform -chdir=infrastructure/terraform/vault force-unlock <lock-id>`.

## Drift detection

- `cron-terraform-drift` runs `terraform plan -detailed-exitcode -lock=false` in both roots daily and fails when config, state, and the real infrastructure disagree — a dashboard edit, a merged-but-unapplied change, or a resource deleted out of band. Applies stay local (`pnpm tf:apply`); the workflow only reads. It authenticates to GCP as the read-only `github-actions-tf-drift` SA (`github-actions-tf-drift.tf`), whose WIF provider accepts only this workflow and `cron-backup` on `main`, and reads state through that SA's `objectViewer` grant. It plans the Vault root too, logging in as `github-actions-tf-drift-role`, which adds read-only access to the module's policies and roles to `github-actions-policy`.
- The repo is public, so the plan body is never printed — the job summary lists changed addresses and actions only. When it goes red, run `pnpm tf:plan` (or `pnpm tf:vault:plan`) locally for the full diff. A new Google resource type the SA can't read (a 403 during refresh) needs a read role added there, not a wider shared SA. A 403 on the state bucket itself means the bucket IAM policy drifted: rerun `pnpm tf:state:bootstrap`.

## State recovery

Every state write leaves the previous one as a noncurrent version for 90 days. To roll a root back (use prefix `vault` for the Vault root):

1. Make sure no run holds the lock, and keep a copy of the current state: `gcloud storage cp gs://vigilant-broccoli-tf-state/infrastructure/default.tfstate ./infrastructure-current.tfstate`.
2. List versions with their generation numbers and update times: `gcloud storage ls --all-versions --long gs://vigilant-broccoli-tf-state/infrastructure/default.tfstate`.
3. Restore one by copying it over the live object, which makes it the newest version: `gcloud storage cp 'gs://vigilant-broccoli-tf-state/infrastructure/default.tfstate#<generation>' gs://vigilant-broccoli-tf-state/infrastructure/default.tfstate`.
4. Run `pnpm tf:plan` and review what the restored state would change before any apply. Delete the local copy from step 1 afterwards: it holds every secret in state.

## Restoring state from backup

Versioning only helps while the state bucket exists. `cron-backup`'s `backup-terraform-state` job keeps a copy outside it: it runs `terraform state pull` nightly for both roots as the read-only `github-actions-tf-drift` SA, through the same `objectViewer` grant `cron-terraform-drift` uses, so it never holds state write access. It fails when that file lists no key or on an empty or invalid pull, archives the two files as `infrastructure.tfstate` and `vault.tfstate`, encrypts the archive with [age](https://age-encryption.org) to every public key in the committed `infrastructure/terraform/tf-state-backup.recipients`, and uploads `terraform-state-backup-<YYYY-MM-DD>.tar.gz.age` to GCS and R2 through `backup-storage.sh` (last 7 in each); the R2 copy survives losing the GCP project. State holds every infrastructure secret in plaintext, so the job writes it only under the runner temp directory and never prints it. `test-smoke-backup-restore` checks each provider's newest copy is fresh and starts with the age header, which catches a plaintext or truncated upload; CI has no key to decrypt with.

One-time key setup (repeat to rotate):

1. On a trusted machine, run `age-keygen -o tf-state-backup.key` (`age` is in `mise.toml`). It prints the public key (`age1…`).
2. Put the public key in `infrastructure/terraform/tf-state-backup.recipients` and merge it through a PR. A public key only encrypts, so it is safe in the public repo, and committing it means a swapped key needs a reviewed change rather than a quiet Vault write. A fork replaces it with its own ([fork identity inventory](../fork-identity-inventory.md)).
3. Save the contents of `tf-state-backup.key` as a Bitwarden secure note, then delete the file. The private key never goes into the repo, Vault, CI, GCP Secret Manager or Terraform ([secret inventory](../infrastructure/secret-management.md#secret-inventory)). To rotate, add the new key on its own line, then remove the old one in a later PR; keep the old private key until every backup encrypted to it has been pruned or expired (7 copies, 90-day bucket expiry).

To restore:

1. Make a private working directory: `RESTORE_DIR=$(mktemp -d)`. Keep decrypted state there and nowhere else.
2. Download the newest backup, from GCS (after `gcloud auth login`) or R2 (with the `BACKUP_R2_*` and `CLOUDFLARE_ACCOUNT_ID` values from Vault exported): `.github/scripts/backup-storage.sh download gcs terraform-state-backup- .tar.gz.age "$RESTORE_DIR/state.tar.gz.age"`.
3. Copy the private key from Bitwarden into `"$RESTORE_DIR/key"`, then decrypt: `age -d -i "$RESTORE_DIR/key" "$RESTORE_DIR/state.tar.gz.age" | tar -xzf - -C "$RESTORE_DIR"`.
4. If the bucket is gone, recreate it with `pnpm tf:state:bootstrap` and run `pnpm tf:init` and `pnpm tf:vault:init`. Compare each backup with the backend's current state: `jq '{serial, lineage}' "$RESTORE_DIR/infrastructure.tfstate"` against `terraform -chdir=infrastructure/terraform state pull | jq '{serial, lineage}'` (likewise `vault.tfstate` and `infrastructure/terraform/vault`). An empty pull, or serial 1 with no resources, means a fresh backend and is safe to push into. A higher backend serial with the same lineage means the backend is newer than the backup: pushing would roll back every change since, so stop unless that state is known corrupt; a bucket that still exists is usually better rolled back through [State recovery](#state-recovery). A different lineage on a backend with resources means the wrong bucket or prefix.
5. Push: `terraform -chdir=infrastructure/terraform state push "$RESTORE_DIR/infrastructure.tfstate"` and `terraform -chdir=infrastructure/terraform/vault state push "$RESTORE_DIR/vault.tfstate"`. `state push` refuses a lower serial or a different lineage on a backend with resources; only add `-force` after step 4 has shown that is intended.
6. Run `pnpm tf:plan` and `pnpm tf:vault:plan` and expect only drift made since the backup, then `rm -rf "$RESTORE_DIR"`.

## Migration from HCP Terraform

One-time runbook for the operator after the change moving state to GCS merges. HashiCorp suspended HCP Terraform on 2026-12-09 after unauthorized access to its hosted environment (HCSEC-2026-64), so this both removes the dependency and treats the state it held as exposed. Run the steps in order, from an up-to-date `main` checkout whose `.terraform/` directories were last initialized against HCP Terraform (that is where `-migrate-state` reads the old backend from), and do not run `pnpm tf:apply` until step 4 passes.

1. **Bootstrap the bucket.** `pnpm gcp:login`, then `pnpm tf:state:bootstrap`. Check its summary line lists the expected operator and both service accounts.
2. **Migrate the infrastructure root.** `cd infrastructure/terraform && terraform init -migrate-state`, answer `yes` to copy the existing state, and if asked for a workspace name for the new backend, keep the state in `default`. `terraform workspace show` must print `default` and `gcloud storage ls gs://vigilant-broccoli-tf-state/infrastructure/` must list `default.tfstate`. The HCP Terraform login from `terraform login` must still be valid for this step. If HCP Terraform is still unavailable, the source cannot be read: wait for it to return, or, if you hold a recent `terraform state pull` copy, run `terraform init -reconfigure` and `terraform state push <file>` instead.
3. **Migrate the Vault root.** The same in `infrastructure/terraform/vault` (prefix `vault`).
4. **Verify.** `pnpm tf:plan` and `pnpm tf:vault:plan` must both report no changes. Changes here mean the wrong state was copied: stop and restore it (see [State recovery](#state-recovery)) rather than applying.
5. **Confirm CI.** Dispatch `cron-terraform-drift` (`gh workflow run cron-terraform-drift`) and confirm it passes, which proves the drift SA can read both prefixes. `manual-replace-code-server` uses the same bucket through `github-actions@` but replaces a VM, so only run it when needed.
6. **Retire HCP Terraform.** Once `gcloud storage ls --all-versions gs://vigilant-broccoli-tf-state/**` shows both state files and the plans above stayed clean: revoke the HCP Terraform user tokens (the CI `vb-ci-*` tokens and the personal `terraform login` token, then `terraform logout`), remove the `TF_CLOUD_TOKEN` key from Vault `kv/data/secrets` and rerun `backup-secrets.sh`, and delete the `vigilant-broccoli-infrastructure` and `vigilant-broccoli-vault` workspaces (and the organization, if nothing else uses it).
7. **Rotate the secrets in state** listed below.

### Secrets to rotate after migration

State sat in HCP Terraform during the incident, so treat every value in it as exposed. Rotate Terraform-generated values with `terraform apply -replace=<address>` (with the `load-vault-tf-env.sh` env, as `pnpm secret-rotation:calendar-sa` does), then `pnpm tf:post-apply` to sync Vault. Several feed a VM's cloud-init, so replacing them replaces that VM: review each plan before applying.

| Secret | Address or source | Rotation |
| --- | --- | --- |
| Backup R2 token (`BACKUP_R2_*`) | `cloudflare_account_token.backup_r2` | Replace, then post-apply |
| Cloudflare Access service tokens | `cloudflare_zero_trust_access_service_token.vault_ci` (`VAULT_CF_ACCESS_CLIENT_*`), `.gitea_ci`, `.code_server_ci` | Replace; the Secret Manager versions update in the same apply |
| Cloudflare tunnel tokens | `cloudflare_zero_trust_tunnel_cloudflared.{vault,rabbitmq,grafana,immich}` (`VB_VM_CLOUDFLARED_TUNNEL_TOKEN` and VM cloud-init) | Replace, then post-apply; the VMs pick up the new token |
| Code-server password | `random_password.code_server_password` | `manual-replace-code-server` with `rotate_password` |
| External values passed in as variables | `CLAUDE_CODE_OAUTH_TOKEN` (code-server cloud-init), `GOOGLE_AUTH_PROVIDER_CLIENT_SECRET` (Supabase settings) | Rotate at the source, update Vault, then `pnpm tf:apply` |
| GCP service account keys | `google_service_account_key.gcs_manager`, `.google_calendar_manager` | `pnpm secret-rotation:calendar-sa`; replace `gcs_manager` the same way |
| Grafana and Loki | `random_password.grafana_admin_password`, `.loki_push_password` (`LOKI_PUSH_PASSWORD`) | Replace, then post-apply and `pnpm logs:shipper:deploy` |
| Immich and Seafile | `random_password.immich_db_password`, `random_password.seafile_*` | Replace; the VMs are rebuilt from cloud-init |
| Nx cache tokens | `random_password.nx_cache_write_token`, `.nx_cache_read_token` | Replace, then post-apply |
| Private keys | `tls_private_key.oci_vm_ci_ssh` (`OCI_VM_SSH_KEY`), `.rabbitmq_ca`, `.rabbitmq`, `.journal_deploy`, `.code_server_origin`, `.gitea_origin`, `.seafile_origin` | Replace, then post-apply |
| RabbitMQ password | `random_password.rabbitmq_password` | Replace, then post-apply |
| Shared app token | `random_password.shared_app_token` (RabbitMQ VM cloud-init) | Replace, then dispatch the `rotate-secrets` workflow so Vault and the apps agree |
