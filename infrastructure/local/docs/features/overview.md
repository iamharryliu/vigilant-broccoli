# Local Infrastructure Overview

How requests and logs flow through the local stack. Details: [k3s-cluster.md](./k3s-cluster.md).

```mermaid
flowchart LR
  browser([Browser]) -->|"*.vigilant-broccoli.internal<br/>/etc/hosts → 127.0.0.1:443"| traefik

  subgraph cluster["k3d cluster (Docker)"]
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

  subgraph pm2["PM2 on the Mac"]
    manager[local-manager-next :1337]
    zones[cloud-services / local-services / music :1338-1340]
    manager -->|zone rewrites| zones
  end

  subgraph docker["Docker containers on the Mac"]
    containers[job-hunt :4300 · docs-md :4400 · journal-md :4401<br/>netalertx :20211 · immich :2283]
  end

  traefik -->|host.k3d.internal| manager & containers
  pm2 & docker -.->|logs| alloy
  github[(GitHub main)] -->|sync| argocd
  manager --> supabase[(Supabase cloud)]
```

| Component | Runs as | Role |
| --- | --- | --- |
| Alloy | k3s pod | Ships pod, Docker, PM2 and `/var/log` logs to Loki |
| Argo CD | k3s pod | Syncs `k3s/manifests` from `main`; merging is the deploy |
| Docker containers | Docker on the Mac | job-hunt, docs-md, journal-md, NetAlertX and Immich, proxied by Traefik |
| Grafana | k3s pod | Dashboards and Explore over Loki and Prometheus |
| Headlamp | k3s pod | Kubernetes UI |
| local-manager-next | PM2 on the Mac | Main dashboard; rewrites to the zone apps |
| Loki | k3s pod | Log store, 30-day retention |
| Prometheus | k3s pod | Metrics from the cluster and Traefik |
| Traefik | k3s pod | HTTPS for every `*.vigilant-broccoli.internal` host |
| Zone apps | PM2 on the Mac | cloud-services-next, local-services-next and music-next, embedded in the manager |
