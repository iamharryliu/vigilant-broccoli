# Personal Workflows

## Table of Contents

- [Update Email Signature](#update-email-signature)
- [Vault Recovery](#vault-recovery)
  - [What Survives Where](#what-survives-where)
  - [Vault Sealed After a Restart](#vault-sealed-after-a-restart)
  - [Vault Data Lost](#vault-data-lost)
  - [Google Account or GCP Project Lost](#google-account-or-gcp-project-lost)
  - [Keeping Recovery Possible](#keeping-recovery-possible)

## Update Email Signature

1. Open Dev Dashboard → Feature Sandbox → Email Signature Manager in local-manager-next and change the field in Signature details (for example the phone number), then Save details. Saving re-pushes the selected signature to Gmail, so there is nothing to paste.
2. Apply the same change to the resume's contact block so they stay consistent.
3. Send a test email to check the layout, images and links.

## Vault Recovery

Vault runs on the GCP VM `vb-free-vm` with file storage on the VM's boot disk, and it auto-unseals through a GCP KMS key. Nothing snapshots that disk, so losing the VM or its disk loses Vault's data. The deploy and app secrets survive only as Bitwarden backups.

### What Survives Where

| Piece | Lives in | Recovered by |
| --- | --- | --- |
| Auto-unseal key | GCP KMS key `vault-unseal-key` (keyring `vault-keyring`) | Nothing: if the key is destroyed, Vault's existing data cannot be decrypted. Rebuild Vault and restore from Bitwarden |
| Deploy and app secrets (`kv/secrets`) | Vault only, plus dated Bitwarden secure notes `vb-vault-secrets-YYYY-MM-DD` (split into `-partN` notes above 5,000 characters) in the `vb-vault-secrets` folder | Restore the newest note; anything changed since that backup has to be re-entered |
| JWT auth roles and `github-actions-*` policies | Vault Terraform root | `pnpm tf:vault:apply` (run by `pnpm tf:apply`) |
| KV mount, JWT auth mount and its GitHub OIDC config | Vault post-init script | `pnpm tf:post-apply` |
| Root token and recovery keys | GCP Secret Manager `VB_VM_VAULT_ROOT_TOKEN`, `VB_VM_VAULT_UNSEAL_KEYS` | Written fresh when post-init initializes a new Vault |
| Terraform-minted secrets (Access service tokens, SSH hosts, VM IPs, Nx cache, backup R2 token), `kv/ci-pr-check`, `kv/deploy-preview` | Terraform state, synced into Vault | `pnpm tf:post-apply` |
| Upptime sync key (`kv/upptime-sync`) | Vault only, not in the Bitwarden backup | Generate a new private key for the Upptime sync GitHub App and `vault kv put kv/upptime-sync UPPTIME_SYNC_GH_APP_PRIVATE_KEY=@key.pem` |

### Vault Sealed After a Restart

1. Run `pnpm gcp:vm:vault:test-local-connection`.
2. If it reports sealed, SSH in (`gcloud compute ssh vb-free-vm --zone=us-central1-a --tunnel-through-iap`) and read `sudo journalctl -u vault -n 50`.
3. A KMS permission error means the VM's service account lost `roles/cloudkms.cryptoKeyEncrypterDecrypter` on `vault-unseal-key`. Restore the grant with `pnpm tf:apply`, wait a couple of minutes for IAM, then `sudo systemctl restart vault`.

### Vault Data Lost

While Vault is down, `pnpm tf:*` falls back to the newest Bitwarden note (it prints a notice), so Terraform still runs. CI jobs that import from Vault fail until the restore finishes.

1. Log in: `pnpm gcp:login` and `bw login`.
2. If the VM image is gone too, rebuild it: `pnpm gcp:vm:image:build`.
3. Run `pnpm tf:apply`. It recreates `vb-free-vm`. On first boot the VM sets up WireGuard and the cloudflared tunnel from Secret Manager. Post-apply then initializes the new Vault, saving the new root token and recovery keys to Secret Manager, enables the mounts, writes the Terraform-minted secrets and updates the laptop WireGuard endpoint. Last, `tf:vault:apply` restores the roles and policies.
4. In Bitwarden, open the newest `vb-vault-secrets-YYYY-MM-DD` note (join its `-part1`, `-part2`, … notes in order) and save the JSON as `~/Desktop/vault-secrets.json`.
5. Run `pnpm gcp:vm:vault:set-secrets`. It replaces the whole of `kv/secrets` with that file, including the Terraform-minted values from step 3.
6. Run `pnpm tf:post-apply` again so the Terraform-minted values overwrite any stale copies from the backup.
7. Restore the Upptime sync key (see the table), then re-enter any secret rotated or added after the backup's date.
8. Check `pnpm gcp:vm:vault:test-local-connection`, then dispatch a workflow that imports from Vault (for example `cron-backup`).
9. Delete `~/Desktop/vault-secrets.json` and run `vbbackup` to take a fresh Bitwarden backup.

### Google Account or GCP Project Lost

The Google account owns Secret Manager, KMS, the Vault VM and the Terraform state bucket, so losing it loses every Tier 0 secret.

1. Recover the account through its recovery account first. Everything above depends on it.
2. If it cannot be recovered, the Bitwarden `vb-vault-secrets` notes and the age-encrypted Terraform state backups in R2 (decrypted with the `TF_STATE_BACKUP_AGE_KEY` Bitwarden note) are what remain. Rebuild in a new project following the repo's vb-free-vm deployment instructions, then restore secrets as in [Vault Data Lost](#vault-data-lost).

### Keeping Recovery Possible

- Run `vbbackup` after every manual Vault change. `pnpm secret-rotation:all` already ends with a Bitwarden backup; single rotation scripts do not.
- Keep the Bitwarden master password and the Google recovery account outside both systems, since restoring either one needs the other.
