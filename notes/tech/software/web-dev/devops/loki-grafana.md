# Loki + Grafana

Self-hosted log and metric aggregation: Loki stores and indexes log streams by label, Prometheus stores metric time series, Grafana queries both (LogQL, PromQL) and draws dashboards, and an agent (Alloy, or a platform-specific shipper) pushes lines and metrics in.

## Table of Contents

- [Stack](#stack)
- [Free Tier](#free-tier)
- [Shipping Logs](#shipping-logs)
- [LogQL Cheatsheet](#logql-cheatsheet)
- [Gotchas](#gotchas)
- [References](#references)

## Stack

| Component | Role | Notes |
| --- | --- | --- |
| Alloy | Collector: tails files/containers, relabels, pushes to Loki | Successor to Promtail (EOL March 2026); config is River syntax (`discovery.docker`, `loki.source.docker`, `loki.write`) |
| Grafana | UI: Explore, dashboards, alerting | Provision datasources, dashboards and alert rules from files under `/etc/grafana/provisioning` so a fresh container comes up configured |
| Loki | Log store: index on labels only, chunks on disk or object storage | Single-binary mode with filesystem storage is fine for one VM; `auth_enabled: false` means no tenant header is needed |
| Prometheus | Metric store: time series from Alloy's exporters via remote write | `--web.enable-remote-write-receiver` lets Alloy push instead of Prometheus scraping; bound disk with `--storage.tsdb.retention.time` plus `--storage.tsdb.retention.size` |
| nginx | Optional auth shim in front of Loki's push API | Loki has no built-in auth — put basic auth (or mTLS) in front before exposing `/loki/api/v1/push` to remote clients |

## Free Tier

- All five components are open source and free to self-host; the only cost is the VM and disk they run on (see [EC2](./aws/ec2.md#free-tier), [Fly.io](./flyio.md#free-tier)).
- Grafana Cloud's hosted free tier (50 GB logs/month, 14-day retention, 3 users) is the alternative when a VM is more trouble than it is worth.

## Shipping Logs

- **Containers on the same host** — Alloy with `discovery.docker` + `loki.source.docker` over the Docker socket; relabel `__meta_docker_container_name` to a `container` label.
- **Fly.io apps** — [fly-log-shipper](https://github.com/superfly/fly-log-shipper) is a Vector image that subscribes to the org's NATS log stream and pushes to a Loki sink with basic auth (`LOKI_URL`, `LOKI_USERNAME`, `LOKI_PASSWORD`; `ACCESS_TOKEN` is a read-only org token). One app covers every app in the org; labels arrive as `fly_app_name`, `fly_region`, `fly_app_instance`, `host`, `level`. JSON log lines are flattened into fields, so `| json` works in LogQL. It can also run off Fly, next to Loki: a `flyctl wireguard create` peer puts the host on the org's private network, and `NETWORK` set to the org's 6PN prefix (the peer config's DNS address minus `::3`) makes it dial NATS at `[<prefix>::3]:4223` instead of `[fdaa::3]:4223`. From a WireGuard peer the stream is subscribe-only: a `PUB` fails with `Parser Error`, so a heartbeat cannot be published into it, but `CONNECT` with the org token and `PING` still prove the login.
- **Vercel / Cloudflare** — log drains to an HTTP endpoint; put a small receiver in front of Loki, since neither speaks the Loki push format natively.
- Keep label cardinality low: app, region, level, container. Request ids, user ids and client IPs belong in the line, not in labels.
- In this repo, the `@vigilant-broccoli/fastify` request log and `honeypot_triggered` lines carry the client IP (Fly-Client-IP). That is personal data, held only as long as Loki keeps logs: 30 days (`retention_period: 720h` in `infrastructure/terraform/cloud-init-grafana.yaml`).

## LogQL Cheatsheet

```
{fly_app_name="production-api"} |= "honeypot_triggered"                        # substring filter
{fly_app_name=~"staging-.+"} | json | status="403"                              # parse JSON line, filter a field
sum(count_over_time({app="api"} |= "honeypot_triggered" [$__range]))            # single number for a stat panel
sum by (fly_app_name) (count_over_time({app=~".+"} |= "x" [$__auto]))           # per-app bar chart
sum by (status) (count_over_time({app="api"} | json | path="/contact" [1h]))    # status breakdown
topk(10, sum by (ip) (count_over_time({app="api"} | json | status=~"4.." [$__range])))  # top sources of 4xx
rate({container="nginx"} |= "error" [5m])                                       # errors per second
quantile_over_time(0.95, {app="api"} |= "latency_ms" | json | unwrap latency_ms | __error__="" [$__auto]) by (route)  # p95 per route
```

`$__range`, `$__auto`, and `$__interval` are Grafana variables; use `[$__range]` with an instant query for totals and `[$__auto]` for time series.

## Gotchas

- Bind-mounted data directories need the container uids: Grafana runs as `472`, Loki as `10001`. A root-owned mount makes Loki crash-loop with permission errors.
- Retention needs the compactor with `retention_enabled: true`; `retention_period` alone does nothing.
- Basic auth via `htpasswd`: `openssl passwd -apr1` produces a hash nginx accepts without installing `apache2-utils`. Generating the hash in Terraform (`bcrypt()`) re-salts every plan and churns anything that embeds it.
- The Vector Loki sink used by fly-log-shipper only supports basic auth, so an identity-aware proxy that expects custom headers (Cloudflare Access service tokens, for instance) cannot sit in front of the push URL.
- `unwrap` fails the whole query on any line missing the field (a plain-text error log, a platform line). Pre-filter with a substring the structured lines carry (`|= "latency_ms"`) and drop leftovers with `| __error__=""` after `unwrap`.
- Group by a route template, never the raw URL: ids and query strings in the path turn one endpoint into thousands of series.
- Keep large dashboard JSON out of VM user data (cloud-init): it counts against the provider's size cap, and on hosts that replace the VM when user data changes every dashboard edit rebuilds the box. Point the file provider at a directory on the persistent data disk and sync the JSON there; with `updateIntervalSeconds` set, Grafana picks up edits and removals without a restart.
- Alloy's built-in exporters cover host metrics and uptime probes without extra containers: `prometheus.exporter.unix` reads the host through `/proc`, `/sys` and `/` bind-mounted into the container (set `procfs_path`, `sysfs_path`, `rootfs_path`; mount `/` with `rslave` so later mounts such as a data volume appear), and `prometheus.exporter.blackbox` takes `targets` from `discovery.file`, so a synced JSON file changes probes without a config reload. Its module `timeout` is capped at 10s.
- Probing a scale-to-zero service (Fly `auto_stop_machines`) every few minutes keeps it awake and billed; give those targets a slower scrape interval, and query sparse series with `last_over_time(metric[interval + margin])` so stat panels don't go blank between scrapes past Prometheus's 5m lookback.
- Provisioned dashboards are read-only in the UI unless `allowUiUpdates: true`; edit the JSON at the source instead.
- File-provisioned alert rules (`apiVersion: 1`, `groups` with `folder`, `interval` and `rules` carrying `uid`, `title`, `condition`, `data`) load only from `<provisioning>/alerting` at startup or on `POST /api/admin/provisioning/alerting/reload`, and removing a rule from the file leaves it in Grafana until a `deleteRules` entry names its `uid`.
- Alerting needs no contact point when something already polls a health endpoint: Grafana's built-in Alertmanager lists firing alerts at `/api/alertmanager/grafana/api/v2/alerts?active=true&silenced=false&inhibited=false`, so a health script can fold them into its status.
- Bind-mounting a directory pins its inode: swapping the source by `rm -rf` and `mv` leaves the container reading the deleted copy. Replace files inside a mounted directory instead, or mount its parent.
- For sparse probe series, a rule's pending period must outlast one scrape interval, since `last_over_time` holds a single failed sample until the next scrape.
- A full disk takes Loki and Grafana down together, so an alert that queries Loki to report low disk space goes silent exactly when it fires. Check disk from outside the stack — a timer writing a marker file that a web server turns into a health status works, and any external uptime monitor can then poll it.
- Bound the inflow as well as watching the outflow: `limits_config.ingestion_rate_mb`, `ingestion_burst_size_mb` and `max_global_streams_per_user` stop one looping producer filling the volume. Container logs land on the host's root disk, not Loki's, so set `log-opts.max-size`/`max-file` in `/etc/docker/daemon.json` too.
- An nginx `proxy_pass` to a literal container name is resolved at startup, so nginx refuses to boot while that container is down. Use `resolver 127.0.0.11` with the host in a variable to defer resolution to request time, so a status endpoint on the same server stays reachable when the backend is not.

## References

- [Loki configuration](https://grafana.com/docs/loki/latest/configure/)
- [Prometheus storage](https://prometheus.io/docs/prometheus/latest/storage/)
- [Alloy components](https://grafana.com/docs/alloy/latest/reference/components/)
- [LogQL](https://grafana.com/docs/loki/latest/query/)
- [Grafana provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- [fly-log-shipper](https://github.com/superfly/fly-log-shipper)
