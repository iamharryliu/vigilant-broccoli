#!/bin/bash
# Fails unless https://loki.vigilant-broccoli.app/health reports 200. The VM's health
# marker refreshes every 5 minutes, so it polls for up to ~7 minutes. Run after
# secret rotation: an expired Fly token stops the log shipper silently and only
# this endpoint (also polled by Upptime) shows it.
set -u

URL="https://loki.vigilant-broccoli.app/health"
ATTEMPTS=14
INTERVAL=30

for i in $(seq 1 "$ATTEMPTS"); do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$URL" || true)
  if [ "$code" = "200" ]; then
    echo "✓ $URL is healthy"
    exit 0
  fi
  echo "[$i/$ATTEMPTS] $URL returned ${code:-000}; retrying in ${INTERVAL}s..."
  sleep "$INTERVAL"
done

echo "ERROR: $URL still unhealthy. \`pnpm grafana:ssh\`, then \`tail -1 /var/log/observability-health.log\` lists the problems: fly-nats-unreachable with nats_probe=rejected means a rejected ACCESS_TOKEN (fix with \`pnpm secret-rotation:fly-log-shipper\`); other nats_probe values point at the tunnel (\`pnpm grafana:log-shipper:push\` recreates it). fly-shipper-errors, fly-logs-stale and fly-shipper-metrics-unreadable come from Vector's metrics: check \`pnpm grafana:logs:shipper\`." >&2
exit 1
