#!/usr/bin/env bash
# Lists global npm/pnpm installs that are not pinned to an exact version, for
# `cron-agentic-pr-create-unpinned-installs`. A range, tag or bare name installs
# whatever was published last, so a rebuild or fresh machine can pull a
# compromised release; lock files do not cover global installs.
#
#   bash .github/scripts/find-unpinned-installs.sh
#
# Run from the repo root. Prints a JSON array of {path, line, spec, text},
# empty when every spec is exact. Scans tracked non-Markdown files for
# `npm install|i|add` and `pnpm add|install|i` with -g/--global (each line up to
# its first shell operator, so a `\` continuation is not followed), plus every
# entry of setup/mac/npmfile.
set -euo pipefail

NPMFILE=setup/mac/npmfile
EXACT='^(@[a-z0-9._~-]+/)?[a-z0-9._~-]+@[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'
# These two files describe the pattern in prose and would match themselves.
SELF_EXCLUDES=(
  ':!.github/scripts/find-unpinned-installs.sh'
  ':!.github/scripts/dispatch-unpinned-install-fixes.sh'
)

emit() {
  local text=${4//$'\t'/ }
  printf '%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "${text:0:200}"
}

check_install_line() {
  local path=$1 line=$2 text=$3 tok in_args=0 global=0
  local -a toks specs=()
  read -ra toks <<< "$text"
  for tok in "${toks[@]}"; do
    case "$tok" in
      '&&' | '||' | ';' | '|' | "\\" | '<' | '>' | '#'*) break ;;
    esac
    if [ "$in_args" = 0 ]; then
      case "$tok" in install | i | add) in_args=1 ;; esac
      continue
    fi
    tok=${tok//\'/}
    tok=${tok//\"/}
    tok=${tok%;}
    case "$tok" in
      -g | --global) global=1 ;;
      -* | '') ;;
      # A variable or substitution names its package at runtime; it cannot be judged here.
      *'$'* | *'`'*) ;;
      *) specs+=("$tok") ;;
    esac
  done
  [ "$global" = 1 ] || return 0
  # The +-guard keeps an empty array from tripping `set -u` on macOS's bash 3.2.
  for tok in ${specs[@]+"${specs[@]}"}; do
    [[ $tok =~ $EXACT ]] || emit "$path" "$line" "$tok" "$text"
  done
}

{
  git grep -nIE '(^|[^a-z0-9_-])p?npm (install|i|add)( |$)' -- . ':!*.md' "${SELF_EXCLUDES[@]}" \
    | while IFS= read -r hit; do
      path=${hit%%:*}
      rest=${hit#*:}
      line=${rest%%:*}
      text=${rest#*:}
      trimmed=${text#"${text%%[![:space:]]*}"}
      case "$trimmed" in '#'* | '//'*) continue ;; esac
      # Start at the npm/pnpm word so a leading `RUN`, `run:` or `alias x="` is not an argument.
      cmd=$(grep -oE 'p?npm (install|i|add)( .*|$)' <<< "$text" | head -n 1)
      check_install_line "$path" "$line" "$cmd"
    done || true

  if [ -f "$NPMFILE" ]; then
    grep -nvE '^[[:space:]]*(#|$)' "$NPMFILE" | while IFS=: read -r n entry; do
      [[ $entry =~ $EXACT ]] || emit "$NPMFILE" "$n" "$entry" "$entry"
    done || true
  fi
} | jq -R -s -c 'split("\n") | map(select(length > 0) | split("\t") | {path: .[0], line: (.[1] | tonumber), spec: .[2], text: .[3]})'
