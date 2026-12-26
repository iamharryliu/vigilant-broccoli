#!/bin/bash
# Creates every Cloudflare Pages project named by an app's ensure-cf-project*
# target that the account lacks, so a new or renamed Pages host can be applied
# (its cloudflare_pages_domain needs the project) before the deploy that would
# otherwise create it. The targets stay the single source of truth.
# Kept to bash 3.2 (macOS /bin/bash): no associative arrays or mapfile.
# Usage: ensure-pages-projects.sh [--dry-run]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
NX_WORKSPACE_DIR="${SCRIPT_DIR}/../../../projects/nx-workspace"
CREATE_PATTERN='wrangler pages project create ([A-Za-z0-9-]+) --production-branch ([A-Za-z0-9._/-]+)'

DRY_RUN=false
case "${1:-}" in
  "") ;;
  --dry-run) DRY_RUN=true ;;
  *) echo "Usage: $0 [--dry-run]" >&2; exit 1 ;;
esac

: "${CLOUDFLARE_API_TOKEN:?CLOUDFLARE_API_TOKEN is not set; run via pnpm tf:ensure-pages-projects}"

wrangler() {
  (cd "$NX_WORKSPACE_DIR" && npx wrangler "$@")
}

commands=$(find "${NX_WORKSPACE_DIR}/apps" -name project.json -not -path '*/node_modules/*' -print0 \
  | xargs -0 jq -r '.targets // {} | to_entries[] | select(.key | startswith("ensure-cf-project")) | .value.command')

# "<name> <production-branch>" per declared project.
wanted=""
while IFS= read -r command; do
  [ -n "$command" ] || continue
  if [[ "$command" =~ $CREATE_PATTERN ]]; then
    wanted+="${BASH_REMATCH[1]} ${BASH_REMATCH[2]}"$'\n'
  else
    echo "ERROR: unparseable ensure-cf-project command: ${command}" >&2
    exit 1
  fi
done <<<"$commands"
wanted=$(printf '%s' "$wanted" | sort -u)

if [ -z "$wanted" ]; then
  echo "ERROR: no ensure-cf-project targets found under ${NX_WORKSPACE_DIR}/apps" >&2
  exit 1
fi

# No `|| true`: an auth or network error must stop tf:plan/tf:apply here rather
# than read as "every project is missing".
existing_json=$(wrangler pages project list --json)
existing=$(jq -r 'if type == "array" then .[]["Project Name"] else error("unexpected wrangler output") end' <<<"$existing_json")

declared=0
missing=0
while read -r name branch; do
  declared=$((declared + 1))
  grep -qxF "$name" <<<"$existing" && continue
  missing=$((missing + 1))
  if $DRY_RUN; then
    echo "would create ${name} (--production-branch ${branch})"
  else
    wrangler pages project create "$name" --production-branch "$branch" >/dev/null </dev/null
    echo "created ${name} (--production-branch ${branch})"
  fi
done <<<"$wanted"

if $DRY_RUN; then verb="missing"; else verb="created"; fi
echo "Pages projects: ${declared} declared, ${missing} ${verb}."
