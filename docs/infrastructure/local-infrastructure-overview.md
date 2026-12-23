# Local Infrastructure Overview

How requests and logs flow through the local stack.

```mermaid
flowchart LR
  browser([Browser]) -->|"*.vigilant-broccoli.internal<br/>/etc/hosts → 127.0.0.1:443"| traefik

  subgraph host["Docker on the Mac"]
    subgraph cluster["k3d cluster"]
      traefik[Traefik]
      argocd[Argo CD]
      grafana[Grafana]
      loki[(Loki)]
      prometheus[(Prometheus)]
      alloy[Alloy]
      headlamp[Headlamp]
      traefik --> grafana & argocd & headlamp & loki
      alloy --> loki
      grafana --> loki & prometheus
      prometheus -.->|scrape| traefik
    end

    subgraph docker["Docker apps"]
      containers[job-hunt :4300 · docs-md :4400 · journal-md :4401<br/>netalertx :20211 · immich :2283]
    end
  end

  subgraph pm2["PM2 on the Mac"]
    manager[local-manager-next :1337]
    zones[cloud-services / local-services / music :1338-1340]
    manager -->|zone rewrites| zones
  end

  traefik -->|host.k3d.internal| manager & containers
  pm2 & docker -.->|logs| alloy
  subgraph cloud["Cloud"]
    github[(GitHub main)]
    supabase[(Supabase)]
  end

  github -->|sync| argocd
  manager --> supabase
```

| Component | Runs as | Role |
| --- | --- | --- |
| Alloy | k3s pod | Ships pod, Docker, PM2 and `/var/log` logs to Loki |
| Argo CD | k3s pod | Syncs `k3s/manifests` from `main`; merging is the deploy |
| Docker apps | Docker on the Mac | job-hunt, docs-md, journal-md, NetAlertX and Immich, proxied by Traefik |
| Grafana | k3s pod | Dashboards and Explore over Loki and Prometheus |
| Headlamp | k3s pod | Kubernetes UI |
| local-manager-next | PM2 on the Mac | Main dashboard; rewrites to the zone apps |
| Loki | k3s pod | Log store, 30-day retention |
| Prometheus | k3s pod | Metrics from the cluster and Traefik |
| Traefik | k3s pod | HTTPS for every `*.vigilant-broccoli.internal` host |
| Zone apps | PM2 on the Mac | cloud-services-next, local-services-next and music-next, embedded in the manager |

## Remote Access

```mermaid
flowchart
USER[User]

subgraph DOCKER[Docker]
  GRAFANA[Grafana]
  IMMICH[Immich]
end

subgraph PM2
  LOCAL_MANAGER_NEXT[Local Manager Next]
end

subgraph CLOUD_SERVICES[Cloud Services]
  GITHUB[Github]
  CLOUDFLARE[Cloudflare]
  FLY_IO[Fly.io]
  GCP[GCP]
  AWS[AWS]
end

subgraph WIREGUARD[Wireguard]
  PERSONAL_CLOUD[Personal Cloud]
  WORK_CLOUDS[Work Clouds]
end

subgraph HOMELAB_PI[Homelab Pi]
  JELLYFIN[Jellyfin]
  MEDIA_DRIVE[(External Media Drive)]
  JELLYFIN-->MEDIA_DRIVE
end

LOCAL_MANAGER_NEXT-->CLOUD_SERVICES
LOCAL_MANAGER_NEXT-->GRAFANA

USER-->WIREGUARD
USER-->TAILSCALE[Tailscale]-->JELLYFIN
USER-->LOCAL_MANAGER_NEXT
USER-->IMMICH
```

## Cloud Infrastructure

- [Github Repo](http://github.com/iamharryliu/vigilant-broccoli/)
  - [Github Actions](https://github.com/iamharryliu/vigilant-broccoli/actions)
- [NPM Packages](https://www.npmjs.com/settings/vigilant-broccoli/packages)
- [Docker Hub Repositories](https://hub.docker.com/repositories/iamharryliu)

```mermaid
flowchart

subgraph DEPLOYED_SERVERLESS_APPS[Deployed Serverless Apps]
  DEPLOYED_SERVERLESS_SERVICES[Services]
  subgraph API_SERVICES[API Services]
    PRODUCER_CONSUMER_APPS[Producer/Consumer Apps]
  end

end


subgraph GITHUB[Github]
  GITHUB_MONOREPO[Github Monorepo]
  GITHUB_ACTIONS[GitHub Actions]
  GITHUB_MONOREPO-->GITHUB_ACTIONS
end
subgraph DEPENDENCY_DISTRIBUTION[Dependency Distribution]
  NPM_PACKAGES[NPM Packages]
  DOCKER_HUB[Docker Hub]
end

subgraph GCP

  SECRET_MANAGER[Secret Manager]
  GCS_BACKUP[GCS Backup Bucket]

  subgraph GCP_VM[GCP VM]
    WIREGUARD[Wireguard]
    VAULT[Vault]
  end

  GCP_SA[GCP Service Account]

  GCP_SA-->GCP_VM
  GCP_SA-->GCS_BACKUP
  GCP_SA-->SECRET_MANAGER
  SECRET_MANAGER-->VAULT

end

subgraph CLOUDFLARE[Cloudflare]
  R2[R2 Buckets]
end

RABBITMQ[(RabbitMQ)]



subgraph DB_SERVICES[Database Services]
  SUPABASE[Supabase]
end

subgraph MESSAGE_SERVICES[Message Services]
  TWILIO[Twilio]
  RESEND[Resend]
  SendGrid[SendGrid]
end

subgraph LLM_SERVICES[LLM Services]
  OPENAI[Open AI]
  ANTHROPIC[Anthropic]
  DEEP_SEEK[Deep Seek]
  GEMINI[Gemini]
  GROK[Grok]
  ELEVEN_LABS[Eleven Labs]
end

subgraph MONEY_SERVICES[Money Services]
  STRIPE[Stripe]
end

subgraph UTILITY_SERVICES[Utility Services]
  CURRENCY_SERVICE[Currency Service]
  WEATHER_SERVICE[Weather Service]
end

RABBITMQ<-->PRODUCER_CONSUMER_APPS[Producer/Consumer Apps]
VAULT-->DEPLOYED_SERVERLESS_APPS

DEPLOYED_SERVERLESS_SERVICES-->API_SERVICES

GITHUB_ACTIONS-->DEPENDENCY_DISTRIBUTION
GITHUB_ACTIONS-->GCP_SA

API_SERVICES-->CLOUDFLARE
API_SERVICES-->LLM_SERVICES
API_SERVICES-->DB_SERVICES
API_SERVICES-->MESSAGE_SERVICES
API_SERVICES-->UTILITY_SERVICES
API_SERVICES-->MONEY_SERVICES

```

## Personal Infrastructure

### Sync Services

- Resilio Sync - Local Device Sync
- Google Drive
- iCloud - iOS Sync

### Storage Services

- GCP Buckets
- Cloudflare Buckets

### Image Services

- Apple Photos - iOS Image/Video Sync
- Google Photos - Image/Video Backup
- Immich - Local Image/Video Sync

### Backups

```mermaid
flowchart LR

subgraph USER[User]
  RECOVERY_ACCOUNT[Recovery Account]
  ACCESS_ACCOUNT[Access Account]
  RECOVERY_ACCOUNT-->ACCESS_ACCOUNT
end

subgraph LOCAL_MACHINE[Local Machine]
  LOCAL_MACHINE_IMMICH[Immich]
  LOCAL_MACHINE_SYNC_SERVICE[Sync Service]
  LOCAL_MACHINE_IMMICH-->LOCAL_MACHINE_SYNC_SERVICE
  BACKUP[Backup]
  BACKUP<-->LOCAL_MACHINE_SYNC_SERVICE
end

GITHUB_REPO[Github Repo]
subgraph GITHUB_ACTIONS[Github Actions]
  GITHUB_ACTIONS_REPO_BACKUP[Backup Repo]
end

subgraph ANOTHER_MACHINE[Another Device]
  ANOTHER_MACHINE_SYNC_SERVICE[Sync Service]
end

subgraph PASSWORD_MANAGER[Pasword Manager]
  APPLE_PASSWORD_MANAGER[Apple Password Manager]
  CHROME_PASSWORD_MANAGER[Chrome Password Manager]
  BITWARDEN[Bitwarden]

  APPLE_PASSWORD_MANAGER-->BITWARDEN
  CHROME_PASSWORD_MANAGER-->BITWARDEN
end

subgraph CLOUD[Cloud]
  CLOUD_DRIVE
  PASSWORD_MANAGER[Pasword Manager]
end

subgraph CLOUD_DRIVE[Cloud Drive]
  GOOGLE_DRIVE[Google Drive]
  ICLOUD[iCloud]
end

RESILIO[Resilio]

RESILIO<-->|Local sync|LOCAL_MACHINE_SYNC_SERVICE
RESILIO<-->|Local sync|ANOTHER_MACHINE_SYNC_SERVICE

BITWARDEN-->|Encypt secrets|BACKUP

USER-->CLOUD
USER-->GITHUB_REPO
USER-->LOCAL_MACHINE
USER-->REMOTE_SECRET_MANAGER
USER-->ANOTHER_MACHINE

REMOTE_SECRET_MANAGER-->GITHUB_ACTIONS


REMOTE_SECRET_MANAGER[Remote Secret Manager]-->BITWARDEN

GITHUB_REPO-->GITHUB_ACTIONS_REPO_BACKUP-->GOOGLE_DRIVE
BACKUP-->|Cloud backup|CLOUD_DRIVE
```

### CI

```mermaid
graph TD

%% Define nodes

TERRAFORM[Terraform]

subgraph INFRASTRUCTURE[Infrastructure]
  GCP[GCP]
  AWS[AWS]
  AZURE[AZURE]
  OCI[OCI]


end

subgraph GITHUB_ACTIONS[Github Actions]
  DEPLOYMENTS[Deployments]
  subgraph AUTOMATIONS[Automations]
    UPDATES[Updates]
    BACKUPS[Backups]
    HEALTH_CHECK[Health Checks]
  end
end

subgraph CLOUDFLARE_PAGES[Cloudflare Pages]
end

subgraph FLYIO_APPLICATIONS[Fly.io Applications]
end


%% Connections
TERRAFORM-->INFRASTRUCTURE
DEPLOYMENTS-->FLYIO_APPLICATIONS
DEPLOYMENTS-->CLOUDFLARE_PAGES

```

### RabbitMQ Email Consumer Architecture

```mermaid
graph LR
  A[Email Request] -->|Publishes message| B[(RabbitMQ Queue)]
  B -->|Delivers message| C[Email Consumer]
  C -->|Sends Email| D[SMTP Server / Email Service]
```
