#!/bin/bash
set -euo pipefail

# Runs Prettier over the files changed since a base ref, plus untracked files,
# without a workspace install: agent sandboxes and the ci-pr-check format job
# have no node_modules, so the lint-staged hook cannot run there. Uses the
# lockfile's Prettier version so output matches the hook's.
#   $1 base ref (default HEAD)  $2 --check to fail when formatting changed anything
# Formats the checkout the script lives in, so calling another worktree's copy
# never rewrites the current directory's files. A copy outside a checkout (the
# sandbox update runners stash one in /tmp before switching to an older PR
# branch) formats the current directory's checkout instead.
SCRIPT_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
if [ "$SCRIPT_ROOT/scripts/shell/format-changed.sh" -ef "${BASH_SOURCE[0]}" ]; then
  cd "$SCRIPT_ROOT"
fi
BASE=${1:-HEAD}
CHECK=0
[ "${2:-}" != --check ] || CHECK=1

# Mirrors the root lint-staged glob in package.json.
FORMAT_PATTERN='\.(js|jsx|ts|tsx|json|html|css|scss|md)$'

PRETTIER_VERSION=$(awk '/^  prettier@/ { sub(/^  prettier@/, ""); sub(/:.*/, ""); print; exit }' pnpm-lock.yaml)

# Prettier exits 2 on an explicitly passed symlink, as in format-staged.sh.
FILES=()
while IFS= read -r -d '' file; do
  if [ -f "$file" ] && [ ! -L "$file" ]; then FILES+=("$file"); fi
done < <(
  { git diff -z --name-only --diff-filter=ACMR "$BASE" --; git ls-files -z --others --exclude-standard; } |
    grep -zE "$FORMAT_PATTERN" || true
)

# Always checked, so a prettier-compact-tables regression fails every PR rather
# than surfacing in whichever PR next edits a nested table. Older PR branches
# checked out by the sandbox runners predate the fixture.
NESTED_TABLE_FIXTURE=scripts/node/fixtures/prettier-nested-table.md
if [ "$CHECK" = 1 ] && [ -f "$NESTED_TABLE_FIXTURE" ] &&
  [[ " ${FILES[*]-} " != *" $NESTED_TABLE_FIXTURE "* ]]; then
  FILES+=("$NESTED_TABLE_FIXTURE")
fi

[ "${#FILES[@]}" -gt 0 ] || exit 0

ORIGINALS=
EXPECTED=
PRETTIER_HOME=$(mktemp -d)
LINKED=0
cleanup() {
  if [ "$LINKED" = 1 ]; then
    rm -f node_modules/prettier
    rmdir node_modules 2>/dev/null || true
  fi
  rm -rf "$PRETTIER_HOME" ${ORIGINALS:+"$ORIGINALS"} ${EXPECTED:+"$EXPECTED"}
}
trap cleanup EXIT

# The prettier-compact-tables plugin imports `prettier`, and an ESM import
# resolves from node_modules only, never from npx's cache. Install the pinned
# version outside the checkout and link it in only when no real install exists,
# so a developer's workspace install is never touched.
npm install --prefix "$PRETTIER_HOME" --no-save --no-package-lock --silent "prettier@$PRETTIER_VERSION"
if [ ! -e node_modules/prettier ]; then
  mkdir -p node_modules
  ln -s "$PRETTIER_HOME/node_modules/prettier" node_modules/prettier
  LINKED=1
fi
PRETTIER="$PRETTIER_HOME/node_modules/.bin/prettier"

if [ "$CHECK" = 0 ]; then
  "$PRETTIER" --write "${FILES[@]}"
  exit 0
fi

# Check mode formats in place and then restores every file, comparing against
# a copy taken first so uncommitted edits are never reported as formatting.
ORIGINALS=$(mktemp -d)
EXPECTED=$(mktemp -d)
for file in "${FILES[@]}"; do
  mkdir -p "$ORIGINALS/$(dirname "$file")"
  cp "$file" "$ORIGINALS/$file"
done

"$PRETTIER" --write "${FILES[@]}"
# A second pass must be a no-op: output that keeps changing fails this check
# whichever form is committed, while lint-staged reverts the fix.
UNSTABLE=$("$PRETTIER" --list-different "${FILES[@]}" || true)
for file in "${FILES[@]}"; do
  mkdir -p "$EXPECTED/$(dirname "$file")"
  cp "$file" "$EXPECTED/$file"
  cp "$ORIGINALS/$file" "$file"
done
if [ -n "$UNSTABLE" ]; then
  echo "ERROR: formatting these files twice gives different results; fix the prettier-compact-tables plugin:" >&2
  echo "$UNSTABLE" >&2
  exit 1
fi

git --no-pager diff --no-index -- "$ORIGINALS" "$EXPECTED" || {
  echo "ERROR: changed files are not Prettier-formatted; run \`bash scripts/shell/format-changed.sh origin/main\` and commit the result." >&2
  exit 1
}
