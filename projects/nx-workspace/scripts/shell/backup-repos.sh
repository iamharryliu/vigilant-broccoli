#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
BACKUP_DIR="$HOME/resilio-sync/backup/repos"
FILENAME="gitea-dump-$(date -u +%Y-%m-%d).zip"

mkdir -p "$BACKUP_DIR"

"$REPO_DIR/infrastructure/terraform/packer/scripts/backup-gitea.sh" "$BACKUP_DIR/$FILENAME"

echo "✓ Repos backed up to $BACKUP_DIR/$FILENAME"

ls -1t "$BACKUP_DIR"/gitea-dump-*.zip | tail -n +6 | xargs rm -f --
