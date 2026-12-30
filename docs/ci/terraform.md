# Terraform

Where infrastructure-as-code lives, how it is applied, where its state is stored, and how drift is detected.

## Table of Contents

- [Applying](#applying)
- [Hostname changes](#hostname-changes)
- [State backend](#state-backend)
- [PR validation](#pr-validation)
- [Drift detection](#drift-detection)
- [State recovery](#state-recovery)
- [Restoring state from backup](#restoring-state-from-backup)
- [Secret rotation](#secret-rotation)

## Applying

- Infrastructure-as-code lives in `infrastructure/terraform/`, driven by the `pnpm tf:*` scripts — resource inventory and operations in [repo-operations.md](../repo-operations.md). Never change Terraform-managed configuration in a provider dashboard or the GitHub UI — the next apply reverts it.
- `pnpm tf:*` exports provider credentials through `load-vault-tf-env.sh`, which reads live Vault `kv/data/secrets` (5s timeout) and falls back to the latest Bitwarden backup with a stderr notice when Vault is unreachable. The fallback is only as fresh as the last `backup-secrets.sh` run.
- Vault's JWT roles and `github-actions-*` policies are a separate root module, `infrastructure/terraform/vault/`, because the infrastructure root creates the VM Vault runs on and reads its own credentials from Vault. `pnpm tf:vault:plan`/`tf:vault:apply` reach Vault at `vault.vigilant-broccoli.app` with the root token and Cloudflare Access service token from GCP Secret Manager (`vault/scripts/load-vault-provider-env.sh`, no Bitwarden fallback), and `pnpm tf:apply` runs `tf:vault:apply` last, after post-apply has bootstrapped Vault. Removing a role or policy there destroys it on apply. `run-vault-post-init.sh` only bootstraps Vault (init, the `kv` and `jwt` mounts, `auth/jwt/config`), so a new VM needs `pnpm tf:vault:apply` after post-init before CI can log in.
- Cloudflare Pages projects are created by wrangler, not Terraform, which only attaches custom domains and DNS to them. So `pnpm tf:apply` first runs `ensure-pages-projects.sh` (also `pnpm tf:ensure-pages-projects`), which reads every app's `ensure-cf-project*` targets, lists the account's projects once and creates the missing ones with the same `--production-branch`; `pnpm tf:plan` runs it with `--dry-run`, so plan only lists them. It fails on a wrangler or auth error, and uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from `load-vault-tf-env.sh`. `cron-terraform-drift` calls `terraform` directly, so it never runs the step.
- The Terraform CLI version lives in `mise.toml` (`terraform = "..."`), and every workflow that runs `terraform` installs it with `jdx/mise-action` (`install_args: terraform`), so unattended runs never pick up a newly published release. Both roots pin `required_version` to the same minor (`~> 1.14.0`); bump `mise.toml` and both constraints together.
- No GCP VM runs as the default compute SA (`gcp-vb-free-vm-service-accounts.tf`). `vb-free-vm` runs as the `vb-free-vm` SA, which can read only `VB_VM_WG_SERVER_PRIVATE_KEY`, `VB_VM_WG_PERSONAL_MBP_PUBLIC_KEY` and `VB_VM_CLOUDFLARED_TUNNEL_TOKEN` and holds the Vault unseal KMS grants (`cryptoKeyEncrypterDecrypter`, plus `cloudkms.viewer` because the seal calls `cryptoKeys.get` at startup and Vault exits with `IAM_PERMISSION_DENIED` without it); Packer build VMs run as the role-less `vb-vm-packer-build` SA (`service_account_email` in `packer/vb-vm.pkr.hcl`). `github-actions` no longer holds `serviceAccountUser` on the default compute SA, since with its project-level `compute.instanceAdmin.v1` that would let a workflow launch a VM with the default SA's `roles/editor`. Give a new VM its own SA with per-secret grants; never grant project-level `secretAccessor`. Changing a VM's SA stops and restarts it, and Vault auto-unseals through KMS on boot, so apply the grants first and let IAM propagate:
  1. `eval $(./infrastructure/terraform/scripts/load-vault-tf-env.sh) && terraform -chdir=infrastructure/terraform apply -target=google_kms_crypto_key_iam_member.vault_unseal -target=google_kms_crypto_key_iam_member.vault_unseal_viewer -target=google_secret_manager_secret_iam_member.vb_free_vm_secret_accessor -target=google_service_account.vb_vm_packer_build`, then wait about two minutes.
  2. `pnpm tf:apply` restarts the VM onto its SA (the instance also `depends_on` both grants). Check `pnpm gcp:vm:vault:test-local-connection`; if Vault stays sealed, read `sudo journalctl -u vault -n 50` on the VM, then `sudo systemctl restart vault` once IAM has propagated, or `pnpm gcp:vm:vault:unseal`.
  3. Rollback: revert the change, target-apply `google_kms_crypto_key_iam_member.vault_unseal` and `google_project_iam_member.vm_default_sa_secret_accessor` first, then `pnpm tf:apply`, which also restores `github-actions`' `serviceAccountUser` grant on the default compute SA. Without Terraform: `gcloud kms keys add-iam-policy-binding vault-unseal-key --keyring=vault-keyring --location=us-central1 --member=serviceAccount:<project number>-compute@developer.gserviceaccount.com --role=roles/cloudkms.cryptoKeyEncrypterDecrypter`, then `gcloud compute instances stop vb-free-vm`, `gcloud compute instances set-service-account vb-free-vm --service-account=<project number>-compute@developer.gserviceaccount.com --scopes=cloud-platform` and `gcloud compute instances start vb-free-vm` (zone `us-central1-a`).

## Hostname changes

A PR that adds, renames or removes a public hostname is applied from its branch before merging, so the DNS exists before `.upptimerc.yml` and `deploy-release`'s `verify-staging` switch to it (a `verify-staging` FAIL line ending in `DNS not found` means this step was skipped):

1. On the PR branch, run `pnpm tf:plan`, then `pnpm tf:apply`: the pre-step creates the new `staging-`/`production-`/`preview-` Pages projects, then Terraform creates their custom domains and DNS and destroys the old ones.
2. Merge promptly, since a renamed or removed old host stops resolving with the apply while `main` still probes it; `deploy` deploys to the projects that already exist. `ci-sync-upptime` republishes `.upptimerc.yml`, but rerun `pnpm grafana:probes:push` so the blackbox probes follow ([upptime.md](../infrastructure/upptime.md)).
3. Once the new hosts serve, delete the obsolete Pages projects with `npx wrangler pages project delete <name>`.

A renamed host replaces its `cloudflare_pages_domain` and `cloudflare_dns_record`, so add no `moved` blocks; the old host is dropped with no redirect unless told otherwise.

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

## PR validation

- The `terraform-fmt` pre-commit hook runs `terraform fmt` on staged `.tf`/`.tfvars` files (offline, no credentials), locally, in the agent sandbox and in `ci-pr-check`'s `pre-commit` job.
- `ci-pr-check`'s `terraform-validate` job runs `terraform fmt -check -recursive`, `terraform init -backend=false` and `terraform validate` in each root (a matrix over `infrastructure/terraform` and `infrastructure/terraform/vault`) when a PR changes `infrastructure/terraform/**` or `ci-pr-check.yml`; otherwise its steps skip. It is credential-free because `pull_request` runs the PR branch's YAML: no Vault, GCP identity or state, so it catches syntax, type and reference errors, not drift. It writes a placeholder `~/.oci/config` because `main.tf` reads the OCI tenancy with `file()` in `locals`, which validate evaluates. Providers are cached in `TF_PLUGIN_CACHE_DIR`, keyed on the root's `.terraform.lock.hcl`; GitHub scopes a cache saved by a `pull_request` run to that PR, so only later pushes to the same PR hit it.
- Both lock files carry `h1:` hashes for `linux_amd64` and `darwin_arm64`. Terraform reuses a cached plugin only when the lock holds its platform's `h1:` hash, and with macOS-only hashes a cache hit fails `init` with `Error while importing … from the shared cache directory: … doesn't match any of the checksums recorded in the dependency lock file`; `TF_PLUGIN_CACHE_MAY_BREAK_DEPENDENCY_LOCK_FILE` does not get past it. After adding or upgrading a provider, refresh both platforms with `terraform providers lock -platform=linux_amd64 -platform=darwin_arm64` in that root, not just `terraform init`.
- The agent sandbox cannot reach `registry.terraform.io`, so sandbox agents run only `terraform fmt` and leave validation to this job ([agent sandbox](../../infrastructure/agent-sandbox/README.md#shell-and-toolchain)).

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

## Secret rotation

State moved from HCP Terraform to this bucket on 2026-12-15 ([#1921](https://github.com/iamharryliu/vigilant-broccoli/pull/1921)), after HashiCorp disclosed unauthorized access to HCP Terraform (HCSEC-2026-64). Every value state held then is treated as exposed; the rows below marked "To do" still carry it.

`pnpm secret-rotation:tf` (`scripts/rotate-tf-secrets.sh`) rotates the Terraform-generated credentials that no VM's cloud-init reads, in one reviewed `terraform apply -replace=...`: it then runs post-apply, reloads `local-manager-next` and deploys staging then production so every app rereads Vault. `pnpm secret-rotation:all` runs it first with `SKIP_APP_REDEPLOY=1`, since its `ci-rotate-secrets` run ends with the same deploys. Replacing deletes the old credential immediately, so its consumers fail until those deploys finish.

Everything else needs its own `terraform apply -replace=<address>` (with the `load-vault-tf-env.sh` env), then `pnpm tf:post-apply`. A value in a VM's cloud-init replaces that VM: review each plan before applying.

| Secret | Address or source | Rotation | Status |
| --- | --- | --- | --- |
| Backup R2 token (`BACKUP_R2_*`) | `cloudflare_account_token.backup_r2` | `secret-rotation:tf` | Rotated 2026-12-16 |
| Cloudflare Access service tokens for CI | `cloudflare_zero_trust_access_service_token.vault_ci` (`VAULT_CF_ACCESS_CLIENT_*`), `.gitea_ci` | `secret-rotation:tf` | Rotated 2026-12-16 |
| Cloudflare Access service tokens for code-server and CI tunnel SSH | `cloudflare_zero_trust_access_service_token.code_server_ci`, `.code_server_ssh_ci`, `.gitea_ssh_ci`, `.rabbitmq_ssh_ci` (`*_CF_ACCESS_CLIENT_*`, `*_SSH_CF_ACCESS_CLIENT_*`) | `secret-rotation:tf`; post-apply reads them from state, so no VM is rebuilt | To do |
| Cloudflare tunnel-check API token (`CLOUDFLARE_TUNNEL_CHECK_API_TOKEN`) | `cloudflare_account_token.tunnel_check` | `secret-rotation:tf` | To do |
| Cloudflare tunnel token for Vault | `cloudflare_zero_trust_tunnel_cloudflared.vault` (`VB_VM_CLOUDFLARED_TUNNEL_TOKEN`) | Replace, then post-apply, on its own: CI reaches Vault through this tunnel | To do |
| Cloudflare tunnel tokens for the other VMs | `cloudflare_zero_trust_tunnel_cloudflared.{rabbitmq,grafana,immich}` | Replace, then post-apply; rebuilds each VM | To do |
| CI SSH key | `tls_private_key.oci_vm_ci_ssh` (`OCI_VM_SSH_KEY`) | Replace, then post-apply, which authorizes the new key on the socket-server and Gitea VMs | To do |
| Code-server password | `random_password.code_server_password` | `manual-replace-code-server` with `rotate_password` | To do |
| External values passed in as variables | `CLAUDE_CODE_OAUTH_TOKEN` (code-server cloud-init), `GOOGLE_AUTH_PROVIDER_CLIENT_SECRET` (Supabase settings) | Rotate at the source, update Vault, then `pnpm tf:apply` | To do |
| GCP service account keys | `google_service_account_key.gcs_manager`, `.google_calendar_manager` | `secret-rotation:tf` | Rotated 2026-12-16 |
| Grafana and Loki | `random_password.grafana_admin_password`, `.loki_push_password` (`LOKI_PUSH_PASSWORD`) | Replace, then post-apply and `pnpm logs:shipper:deploy`; rebuilds the Grafana VM | To do |
| Immich and Seafile | `random_password.immich_db_password`, `random_password.seafile_*` | Replace; rebuilds each VM from cloud-init | To do |
| Nx cache tokens | `random_password.nx_cache_write_token`, `.nx_cache_read_token` | `secret-rotation:tf` | Rotated 2026-12-16 |
| Origin and deploy keys | `tls_private_key.journal_deploy`, `.code_server_origin`, `.gitea_origin`, `.seafile_origin` | Replace, then post-apply; rebuilds the Seafile, code-server and Gitea VMs | To do |
| RabbitMQ CA, server key, password and shared app token | `tls_private_key.rabbitmq_ca`, `.rabbitmq`, `random_password.rabbitmq_password`, `.shared_app_token` | Replace together (one socket-server VM rebuild), then post-apply and the `ci-rotate-secrets` workflow so Vault and the apps agree. `ci-rotate-secrets` alone changes only the live broker password and Vault, not the value cloud-init reapplies | To do |
