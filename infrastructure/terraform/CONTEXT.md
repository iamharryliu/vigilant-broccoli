# Agent Context — infrastructure/terraform

Read [terraform.md](../../docs/ci/terraform.md) (no dashboard or GitHub UI edits, state, local applies, drift detection) and [github-repo-protection.md](../../docs/infrastructure/github-repo-protection.md) (`main`'s ruleset and bypass actors).

## Table of Contents

- [Nuances](#nuances)
  - [A partial `observability` block on `cloudflare_workers_script` replans forever](#a-partial-observability-block-on-cloudflare_workers_script-replans-forever)
  - [A replaced OCI VM dies on `container name "/watchtower" is already in use`](#a-replaced-oci-vm-dies-on-container-name-watchtower-is-already-in-use)
  - [A new OCI API key returns 401 for ~5 minutes while reporting `ACTIVE`](#a-new-oci-api-key-returns-401-for-5-minutes-while-reporting-active)
  - [Pinning a Supabase-advanced key in a `supabase_settings` JSON attribute fails with `inconsistent result after apply`](#pinning-a-supabase-advanced-key-in-a-supabase_settings-json-attribute-fails-with-inconsistent-result-after-apply)
  - [Replacing a Cloudflare Access service token fails with `service_token_in_use`](#replacing-a-cloudflare-access-service-token-fails-with-service_token_in_use)
  - [A tunnel-only SSH VM is unreachable when its cloudflared is down](#a-tunnel-only-ssh-vm-is-unreachable-when-its-cloudflared-is-down)
  - [A rebuilt RabbitMQ broker refuses every consumer with `ACCESS_REFUSED`](#a-rebuilt-rabbitmq-broker-refuses-every-consumer-with-access_refused)

## Nuances

### A partial `observability` block on `cloudflare_workers_script` replans forever

Cloudflare provider 5.x treats omitted `observability` fields as null, while the API returns defaults. A partial object therefore produces a perpetual diff and re-uploads the Worker on each apply. Specify `head_sampling_rate`, `logs` and `traces` fully, matching the API defaults as in `cloudflare-nx-cache.tf`; apply the same pattern to new Worker resources.

### A replaced OCI VM dies on `container name "/watchtower" is already in use`

Any change to `oci_core_instance.rabbitmq`'s `metadata.user_data` forces replacement, which puts `post-apply` and a fresh cloud-init run on the same clock. `packer/scripts/sync-socket-server-token.sh` must wait for cloud-init to finish (`done` or `degraded done`) before running Compose. The compose file and Docker daemon exist earlier; starting then races cloud-init for explicit container names (the clash can name `caddy` or `socket-server-socketio` instead of `/watchtower`) and can leave Watchtower running with literal `DOCKER_API_VERSION_PLACEHOLDER`, silently disabling updates.

After a replacement failure, check `cloud-init status --long`, `grep DOCKER_API_VERSION /opt/socket-server/docker-compose.yml`, then `sudo docker inspect watchtower --format '{{.Config.Env}}'`. Once cloud-init is done, recover with `sudo docker compose -f /opt/socket-server/docker-compose.yml up -d --force-recreate`, then rerun `pnpm tf:post-apply`.

### A new OCI API key returns 401 for ~5 minutes while reporting `ACTIVE`

New keys report `ACTIVE` before signed requests are accepted; propagation took about five minutes in this tenancy. Poll a signed request, not lifecycle state. `packer/scripts/rotate-oci-api-key.sh` waits 180 seconds, then retries for another 450. Retry verification after propagation before diagnosing a signing bug.

### Pinning a Supabase-advanced key in a `supabase_settings` JSON attribute fails with `inconsistent result after apply`

The provider refreshes only keys present in the configured JSON (`storage`, `auth`, etc.), so a key Supabase changes on its own, such as `storage.migrationVersion`, conflicts once pinned and needs a manual bump after every service migration. Omit such keys; omitted keys are never read back. If an apply reports this error for a key you did set, remove it rather than copying the live value from the error.

### Replacing a Cloudflare Access service token fails with `service_token_in_use`

Cloudflare refuses to delete a service token that an Access policy still includes (error `12139`), while Terraform's default replace deletes first. So every `cloudflare_zero_trust_access_service_token` carries `lifecycle { create_before_destroy = true }`: the new token is created, the policy and any `google_secret_manager_secret_version` holding it are updated, and only then is the old one deleted. Without it, a `-replace` fails after the dependent Secret Manager versions have already been destroyed (seen on 2026-12-16 with `vault_ci`, which left `VAULT_CF_ACCESS_*` with no usable version and cut CI and `load-vault-tf-env.sh` off from Vault). To recover, add the still-valid old token from state back as a new Secret Manager version, then rerun the replace with the lifecycle in place.

### A tunnel-only SSH VM is unreachable when its cloudflared is down

grafana-vm and immich-vm have no inbound security-group rules, seafile-vm keeps only 80/443 from Cloudflare IPs for its A-record web path, code-server-vm's security list opens only 80/443 to Cloudflare, and rabbitmq-vm's `rabbitmq_sl` and gitea-vm's `gitea_sl` have no tcp/22 rule: SSH rides each VM's Cloudflare tunnel (`ssh://` ingress on `var.<vm>_ssh_domain`, `var.gitea_host_ssh_domain` for Gitea since `gitea_ssh_domain` is git-SSH on :2222; `pnpm grafana:ssh` / `pnpm immich:ssh` / `pnpm seafile:ssh` / `pnpm code-server:ssh` / `pnpm oci:vm:ssh` / `pnpm gitea:ssh` via `cloudflared access ssh`; scripts that call `ssh` directly use `infrastructure/lib/tunnel-ssh.sh`; CI through `.github/actions/cloudflared-ssh` with a service token). Seafile's cloudflared starts with the rest of its Compose stack only after `mount-data-and-start.sh` mounts the data volume, so a failed mount also leaves it without SSH. cloudflared runs as a Compose container, so the ingress targets `host.docker.internal:22`, which `extra_hosts: host.docker.internal:host-gateway` in `cloud-init-<vm>.yaml` maps to the Docker host; `localhost:22` would hit the container itself, and `network_mode: host` would break the Compose DNS names (`grafana`, `loki-gateway`, `immich-server`, `rabbitmq`) the HTTP ingresses use. sshd's default `ListenAddress 0.0.0.0` covers the bridge gateway.

A command that stops cloudflared kills the SSH session running it, so a remote `docker compose down` never reaches its `up -d` and leaves the VM unreachable. The `<vm>:reset` scripts therefore go through `scripts/shell/vm-compose-reset.sh`, which rebuilds every service and named volume except cloudflared.

If the tunnel or container is down (failed cloud-init, bad token), SSH is gone too; the daily `cron-check-cloudflare-tunnels` workflow is what notices, opening a TODO-row PR on a `degraded` tunnel and failing on any tunnel the Cloudflare API reports `down` or `inactive` (and on an Access service token within 7 days of expiry), since `test-security-cloudflare-access` gets Access's 302 either way. On AWS, recover either by temporarily re-adding a tcp/22 `ingress` block to `aws_security_group.<vm>` (ideally scoped to your IP), `pnpm tf:apply`, SSH to `terraform output -raw aws_<vm>_public_ip`, then remove the block and apply again; or with the EC2 serial console (needs a password-enabled user, none by default). For code-server-vm, re-add a tcp/22 `ingress_security_rules` block to `oci_core_security_list.code_server_sl` the same way and SSH to `terraform output -raw oci_code_server_public_ip`; its web path (code./shell. through Caddy) does not depend on the tunnel, so only SSH and `cron-refresh-code-server-github-token` break. On rabbitmq-vm, re-add it to `oci_core_security_list.rabbitmq_sl` and SSH to `terraform output -raw oci_vm_public_ip`. For gitea-vm, do the same with `oci_core_security_list.gitea_sl` and `terraform output -raw oci_gitea_public_ip`, or use an OCI instance console connection (same password-enabled-user caveat); its web path and git-SSH on :2222 do not depend on the tunnel, so only host SSH and the `cron-backup` Gitea dump break. OCI security-list edits do not replace the instance. A replaced VM presents a new host key under the same hostname, and `ssh-keyscan` cannot reach it through the tunnel, so `pnpm grafana:replace`, `pnpm immich:replace`, `pnpm seafile:replace` and `pnpm code-server:replace` run `ssh-keygen -R` on the SSH hostname, and `post-apply.sh` does so for `ssh-queue.vigilant-broccoli.app` and `ssh-gitea.vigilant-broccoli.app` on every run; after a grafana, Immich, Seafile or code-server replace by `pnpm tf:apply` run `ssh-keygen -R ssh-<vm>.vigilant-broccoli.app` yourself.

Two checks keep port 22 closed. The `no-public-ssh` pre-commit hook (`scripts/ci/check-public-ssh.py`, also run by `ci-pr-check`) fails on any security group, security list or GCP firewall rule that opens tcp/22 to `0.0.0.0/0` or `::/0`, except the VMs in its `PENDING_TUNNEL_SSH` set that are still waiting for the tunnel move (TODO 17daeb; empty now that every VM is migrated). A migration PR removes its VM from that set; the hook also fails while a listed VM no longer opens 22. A recovery rule scoped to your IP passes the hook. Daily, `test-security-cloudflare-access` probes port 22 on the live origin IP for matrix entries with `ssh_closed: true`, reading the IP from the Terraform-managed `GRAFANA_VM_IP`, `IMMICH_VM_IP`, `SEAFILE_VM_IP` and `RABBITMQ_VM_IP` Actions variables, or for code-server and gitea from the `CODE_SERVER_VM_IP` and `GITEA_VM_IP` Vault secrets.

### A rebuilt RabbitMQ broker refuses every consumer with `ACCESS_REFUSED`

Replacing `oci_core_instance.rabbitmq` boots a broker with Terraform's `random_password.rabbitmq_password` (cloud-init), while Vault's `RABBITMQ_CONNECTION_STRING` and the Fly consumers keep the password from the last `rotate-rabbitmq-password.sh` run. Every consumer then logs `ACCESS_REFUSED - Login was refused using authentication mechanism PLAIN` (amqplib: `Handshake terminated by server: 403 (ACCESS-REFUSED)`), and `test-smoke-email-service` returns 500 `Failed to queue emails`. Seen on 2026-12-22 after the tunnel-SSH replacement (#1999).

`post-apply.sh` now checks Vault's password against the broker with `rabbitmqctl authenticate_user` and runs the rotation when it is rejected, failing when the broker cannot be reached through `ssh-queue.vigilant-broccoli.app`. Recover with `pnpm secret-rotation:rabbitmq`, which resets the broker, Vault and the staging and production Fly app of every service listing `RABBITMQ_CONNECTION_STRING` in its `.env.example`. Do not repair a consumer with `nx run <app>:deploy:secrets[:production]` alone: it stages the secret, which applies only after `flyctl secrets deploy -a <app>` or the next `flyctl deploy`.
