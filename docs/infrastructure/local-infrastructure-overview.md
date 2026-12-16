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

## Tools

Versions of CLI tools are pinned in root `mise.toml` (Node in `.nvmrc`).

| Tool | What it is |
| --- | --- |
| age | Small file-encryption tool; encrypts Terraform state backups |
| Alloy | Grafana's telemetry collector; ships logs to Loki |
| Ansible | Agentless configuration management over SSH |
| Anthropic | Claude model API |
| Argo CD | GitOps controller that syncs Kubernetes manifests from Git |
| AWS | Amazon's cloud platform |
| AWS S3 | Amazon object storage |
| Bash | Unix shell and scripting language |
| Better Auth | TypeScript authentication library |
| Bitwarden | Password manager |
| Caddy | Web server and reverse proxy with automatic HTTPS |
| Claude Code | Anthropic's agentic coding CLI |
| Cloudflare | DNS, CDN, tunnels and edge platform |
| Cloudflare R2 | S3-compatible object storage without egress fees |
| Cloudflare Workers | Serverless functions at Cloudflare's edge |
| cloudflared | Cloudflare Tunnel client for exposing local services |
| code-server | VS Code running in a browser on a remote machine |
| Codex | OpenAI's agentic coding CLI |
| d3-force | Force-directed graph layout from D3 |
| DeepSeek | LLM provider |
| dnd-kit | Drag-and-drop toolkit for React |
| Docker | Container runtime and image builder |
| Docker Compose | Multi-container definitions in a YAML file |
| Docker Hub | Public container image registry |
| ElevenLabs | Text-to-speech and voice API |
| esbuild | Fast JavaScript/TypeScript bundler |
| ESLint | JavaScript/TypeScript linter |
| Fastify | Node.js web framework for the API services |
| Fly.io | Platform that runs containers as microVMs close to users |
| Font Awesome | Icon set |
| FullCalendar | Calendar UI component |
| Gemini CLI | Google's agentic coding CLI |
| Git | Distributed version control |
| Gitea | Self-hosted Git service |
| GitHub | Git hosting and pull requests |
| GitHub Actions | GitHub's CI/CD workflows |
| github-slugger | Generates heading anchors the way GitHub does |
| Google Analytics | Web traffic analytics |
| Google Cloud Platform | Google's cloud platform |
| Google Cloud Storage | Google object storage |
| Google Gemini | Google's LLM |
| Google OAuth | Sign-in with Google accounts |
| Google reCAPTCHA | Bot detection for forms |
| Google Secret Manager | GCP's secret store |
| Google Workspace APIs | Tasks and Calendar APIs |
| Grafana | Dashboards and exploration over logs and metrics |
| Hammerspoon | macOS automation scripted in Lua |
| HashiCorp Vault | Secret store and credential broker |
| HCL | HashiCorp Configuration Language used by Terraform |
| Headlamp | Kubernetes web UI |
| Helm | Kubernetes package manager |
| Immich | Self-hosted photo library |
| isomorphic-dompurify | HTML sanitizer that runs on server and client |
| JavaScript | Language of the web and Node.js |
| Jellyfin | Self-hosted media server |
| Jest | JavaScript test runner |
| k3d | Runs k3s clusters inside Docker |
| k3s | Lightweight Kubernetes distribution |
| k9s | Terminal UI for Kubernetes |
| Karabiner-Elements | macOS keyboard remapper |
| kubectl | Kubernetes command-line client |
| Kubernetes | Container orchestrator |
| Leaflet / react-leaflet | Interactive maps and their React bindings |
| Loki | Log store queried from Grafana |
| lucide-react | Icon set for React |
| marked | Markdown to HTML parser |
| mise | Installs and pins tool versions from `mise.toml` |
| MongoDB | Document database |
| Motion | Animation library for React |
| Neovide | Graphical front end for Neovim |
| Neovim | Modal text editor |
| Next.js | React framework for the UI apps |
| Nginx | Web server and reverse proxy |
| Node.js | JavaScript runtime |
| Nodemailer | Email sending library for Node.js |
| npm | JavaScript package registry and publishing |
| Nx | Monorepo build system with affected-project detection |
| Ollama | Runs LLMs locally |
| Open-Meteo | Free weather API |
| OpenAI | GPT model API |
| OpenWeatherMap | Weather API |
| Oracle Cloud Infrastructure | Oracle's cloud platform |
| Packer | Builds machine images from templates |
| Playwright | Browser automation and end-to-end testing |
| PM2 | Node.js process manager |
| pnpm | Package manager for the workspace |
| PostgreSQL | Relational database |
| Prettier | Code formatter |
| Prometheus | Metrics store and scraper |
| Python | General-purpose scripting language |
| RabbitMQ | Message broker |
| Radix UI | Unstyled accessible UI primitives |
| React | UI library |
| React Router | Client-side routing for React |
| react-markdown | Renders Markdown as React components |
| recharts | Chart components for React |
| Redis | In-memory key-value store and cache |
| Resend | Transactional email API |
| Rollup | JavaScript module bundler |
| Sanity | Headless CMS |
| Sanity CLI | Command line for Sanity projects |
| Seafile | Self-hosted file sync and storage |
| Slack | Team chat; apps built with its API |
| Slack Bolt | Framework for Slack apps |
| Socket.IO | Real-time websocket communication |
| SQLite | Embedded file-based database |
| Stripe | Payments API |
| styled-components | CSS-in-JS for React |
| Supabase | Hosted Postgres with auth and storage |
| Supabase Auth | Supabase's authentication service |
| Supabase DB | Supabase's hosted PostgreSQL |
| SWC | Fast Rust-based JavaScript/TypeScript compiler |
| Tailscale | WireGuard-based mesh VPN |
| Tailwind CSS | Utility-first CSS framework |
| Terraform | Infrastructure as code |
| Traefik | Reverse proxy and ingress controller |
| Twilio | SMS and voice API |
| TypeScript | Typed superset of JavaScript |
| Upptime | Uptime monitor and status page built on GitHub Actions |
| Vercel | Frontend hosting platform |
| Vim | Modal text editor |
| Vite | Frontend dev server and bundler |
| Vitest | Vite-native test runner |
| VS Code | Code editor |
| Watchtower | Auto-updates running Docker containers |
| Webpack | JavaScript module bundler |
| WireGuard | Fast VPN protocol |
| xAI | Grok model API |
| YAML | Human-readable configuration format |
| Yjs | CRDT library for real-time collaboration |
| Zod | TypeScript schema validation |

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
