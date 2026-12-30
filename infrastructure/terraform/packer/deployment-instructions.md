# Deployment Instructions

## OCI RabbitMQ

### Prerequisites

Set up `./.oci/config` — see [Auth Tokens](https://cloud.oracle.com/identity/domains/my-profile/auth-tokens?region=ca-toronto-1) for API key setup.

### Deploy

```bash
cd terraform
terraform init
terraform apply
```

---

## GCP vb-free-vm

### 1. Create Secret Manager secrets + IAM

```bash
cd terraform
terraform apply \
  -target=google_project_service.secretmanager \
  -target=google_secret_manager_secret.wg_server_private_key \
  -target=google_secret_manager_secret.wg_server_public_key \
  -target=google_secret_manager_secret.wg_personal_mbp_public_key \
  -target=google_service_account.vb_vm_packer_build
```

The VM's own `vb-free-vm` service account and its per-secret and KMS grants are created by the full apply in step 4, before the instance. The Packer build in step 3 runs as `vb-vm-packer-build`, which has no roles.

WireGuard is for laptop access only. CI reaches Vault through the cloudflared tunnel at `vault.vigilant-broccoli.app` — the tunnel, DNS record, Access service token, `VB_VM_CLOUDFLARED_TUNNEL_TOKEN` GCP secret, and the `VAULT_CF_ACCESS_*` GitHub Actions secrets are all created by the full `terraform apply` (see `cloudflare-vault.tf`); `cloudflared-init.sh` picks the tunnel token up on first boot.

### 2.Generate WireGuard keys + populate secrets

```bash
SERVER_PRIV=$(wg genkey)
SERVER_PUB=$(echo "$SERVER_PRIV" | wg pubkey)

echo -n "$SERVER_PRIV" | gcloud secrets versions add VB_VM_WG_SERVER_PRIVATE_KEY --data-file=- --project=vigilant-broccoli
echo -n "$SERVER_PUB"  | gcloud secrets versions add VB_VM_WG_SERVER_PUBLIC_KEY  --data-file=- --project=vigilant-broccoli

echo "Server public key (for wg0.conf [Peer]): $SERVER_PUB"
```

### 3.Build VM image

```bash
npm run gcp:vm:image:build
```

### 4.Deploy VM

```bash
cd terraform
terraform apply
```

First boot runs `wg-init.service` and `cloudflared-init.service` (tunnel token from Secret Manager). Verify the tunnel with `sudo systemctl status cloudflared` on the VM, or `curl https://vault.vigilant-broccoli.app/v1/sys/health` with the Access service token headers.

### 5.Laptop WireGuard config

Write `/opt/homebrew/etc/wireguard/vb.conf`:

```ini
[Interface]
PrivateKey = <private key matching VB_VM_WG_PERSONAL_MBP_PUBLIC_KEY>
Address = 10.0.1.3/24

[Peer]
PublicKey = <SERVER_PUB from step 2>
Endpoint = <VM-external-IP>:51820
AllowedIPs = 10.0.1.0/24
PersistentKeepalive = 25
```

```bash
sudo wg-quick up vb
```

### 6. Initialize Vault + configure (first boot only)

```bash
npm run gcp:vm:post-init
```

Initializes Vault, saves unseal keys + root token to GCP Secret Manager, unseals, and configures the KV engine and JWT auth. Then create the GitHub Actions JWT roles and policies, which Terraform manages:

```bash
pnpm tf:vault:apply
```

After every VM restart, you'll need to re-unseal Vault — see step 10 below.

### 9.Regenerate Vault TLS cert + update WireGuard endpoint (optional)

```bash
npm run gcp:vm:regen-cert
```

Regenerates Vault TLS cert with current external IP, restarts Vault, copies cert to `projects/nx-workspace/scripts/vault-ca.crt`, and updates WireGuard endpoint. Vault will need to be unsealed after (`npm run gcp:vm:vault:unseal`).

To update WireGuard endpoint only:

```bash
npm run gcp:vm:update-wg
```

### 7.Test Vault access

```bash
npm run gcp:vm:vault:test-local-connection
```

Verify Vault is unsealed and accessible.

### 8.Populate secrets

Create `~/.vault-secrets.json`:

```json
{
  "CLOUDFLARE_ACCOUNT_ID": "...",
  "CLOUDFLARE_API_TOKEN": "...",
  "FLY_API_TOKEN": "..."
}
```

Then run:

```bash
npm run gcp:vm:vault:set-secrets
```

### 10.After VM restart

```bash
npm run gcp:vm:vault:unseal
```

If external IP changed:

```bash
npm run gcp:vm:regen-cert
npm run gcp:vm:vault:unseal
sudo wg-quick down vb && sudo wg-quick up vb
```

### 11.Seal Vault

```bash
npm run gcp:vm:vault:seal
```

### 12.Rebuilding image

```bash
npm run gcp:vm:image:build
cd infrastructure/terraform && terraform apply   # destroys /opt/vault/data — re-run steps 6-9
```
