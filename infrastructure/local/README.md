# Local Infrastructure

Local k3s cluster, run by k3d, for self-hosted services (photos, logs, dashboards) behind Traefik. See [local-infrastructure-overview.md](../../docs/infrastructure/local-infrastructure-overview.md) for a diagram and [k3s-cluster.md](./docs/features/k3s-cluster.md) for details.

## Table of Contents

- [Networking](#networking)
- [Observability](#observability)
- [Stack](#stack)

## Networking

- [manager.vigilant-broccoli.internal](https://manager.vigilant-broccoli.internal) - Main application
- [grafana.vigilant-broccoli.internal](https://grafana.vigilant-broccoli.internal) - Log dashboards
- [loki.vigilant-broccoli.internal](https://loki.vigilant-broccoli.internal) - Log aggregation
- [headlamp.vigilant-broccoli.internal](https://headlamp.vigilant-broccoli.internal) - Kubernetes dashboard
- [argocd.vigilant-broccoli.internal](https://argocd.vigilant-broccoli.internal) - GitOps sync of the cluster manifests
- [job-hunt.vigilant-broccoli.internal](https://job-hunt.vigilant-broccoli.internal) - Job Hunt app (proxied to the [job-hunt-next](../../projects/nx-workspace/apps/ui/job-hunt-next/) container via `host.k3d.internal:4300`)
- [journal.vigilant-broccoli.internal](https://journal.vigilant-broccoli.internal) - Editable journal viewer over `~/journal` (proxied to the [journal-md](../../projects/nx-workspace/apps/ui/journal-md/) container via `host.k3d.internal:4401`)
- [docs.vigilant-broccoli.internal](https://docs.vigilant-broccoli.internal) - Editable Docs MD (proxied to the [docs-md](../../projects/nx-workspace/apps/ui/docs-md/) container via `host.k3d.internal:4400`)
- [chat.vigilant-broccoli.internal](https://chat.vigilant-broccoli.internal) - Chat app with task tools (PM2 on the Mac, proxied via `host.k3d.internal:1341`; `pnpm nx run chat:pm2:reload`)
- [netalertx.vigilant-broccoli.internal](https://netalertx.vigilant-broccoli.internal) - NetAlertX network audit (proxied to the [netalertx](./netalertx/) container via `host.k3d.internal:20211`)
- [images.vigilant-broccoli.internal](https://images.vigilant-broccoli.internal) - Immich photo management (proxied to the standalone [immich stack](../immich/) via `host.k3d.internal:2283`)

## Observability

### Log Flow

**Sources:**

- PM2 apps (cloud-services-next, local-manager-next, local-services-next, music-next) → `~/.pm2/logs/`
- Docker containers outside the cluster → Docker socket
- Cluster pods → Kubernetes API
- System logs → `/var/log/`

**Pipeline:**

1. Alloy reads the host paths and Docker socket that k3d mounts into the server node, and pod logs through the Kubernetes API
2. Sends to Loki via HTTP push API
3. Queryable in Grafana Explore (Loki datasource)

### Docker Log Configuration

**Apply via Docker Desktop UI:**
Preferences → Docker Engine → paste contents of `docker-daemon-config.json` → Apply & Restart

**Config:**

- `log-driver: json-file` — standard Docker logging
- `max-size: 10m` — rotate logs at 10MB
- `max-file: 3` — keep 3 log files (~30MB per container)
  **Why:** Alloy backfills each container's retained log on first start; Loki rejects entries older than its 7-day ingestion window, so smaller retained logs mean fewer rejected batches.

## Stack

- Language
  - YAML
  - Bash
- Tooling
  - Helm
  - k3d
  - k3s
  - k9s
  - kubectl
  - Kustomize
- Services
  - Alloy
  - Argo CD
  - Grafana
  - Headlamp
  - Loki
  - Prometheus
  - Traefik
