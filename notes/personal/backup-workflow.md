# Backup Workflow

## Table of Contents

- [Backup Contents](#backup-contents)
- [Backup Workflows](#backup-workflows)
  - [Cloud Storage Backup](#cloud-storage-backup)
  - [Physical Storage Backup](#physical-storage-backup)

## Backup Contents

| Content | Source | Drive Destination |
| --- | --- | --- |
| Documentation | `~/resilio-sync/backup/docs` | `backup/docs` |
| Music library | `~/resilio-sync/backup-media/dj-music-library` | `backup-media/dj-music-library` |
| Repos | `~/resilio-sync/backup/repos` | `backup/repos` |
| Secret exports | `~/resilio-sync/backup/bitwarden` | `backup/bitwarden` |
| vigilant-broccoli | `~/resilio-sync/backup/vigilant-broccoli` | `backup/vigilant-broccoli` |

## Backup Workflows

### Cloud Storage Backup

```mermaid
flowchart LR
    CRON_BACKUP["cron-backup.yml<br/>nightly"]
    STORAGE_SCRIPT["backup-storage.sh<br/>keeps last 7 per prefix"]
    RESTORE_TEST["test-smoke-backup-restore.yml<br/>weekly"]
    subgraph SOURCES["Stores"]
        GITHUB["GitHub repo"]
        GITEA["Gitea (OCI VM)"]
        MONGODB["MongoDB"]
        SUPABASE["Supabase"]
        NEON["Neon"]
        TF_STATE["Terraform state"]
    end
    subgraph DUMPS["Dumps"]
        REPO_BACKUP["repo-backup-*.zip"]
        GITEA_BACKUP["gitea-backup-*.zip"]
        MONGODB_BACKUP["mongodb-backup-*.gz"]
        SUPABASE_BACKUP["supabase-backup-*.sql.gz"]
        NEON_BACKUP["neon-backup-*.sql.gz"]
        TF_STATE_BACKUP["terraform-state-backup-*.tar.gz.age"]
    end
    subgraph BUCKETS["vigilant-broccoli-backup (90-day expiry)"]
        GCS["GCS"]
        R2["Cloudflare R2"]
    end
    CRON_BACKUP --> SOURCES
    GITHUB --> REPO_BACKUP
    GITEA --> GITEA_BACKUP
    MONGODB --> MONGODB_BACKUP
    SUPABASE --> SUPABASE_BACKUP
    NEON --> NEON_BACKUP
    TF_STATE --> TF_STATE_BACKUP
    DUMPS --> STORAGE_SCRIPT
    STORAGE_SCRIPT --> GCS
    STORAGE_SCRIPT --> R2
    GCS --> RESTORE_TEST
    R2 --> RESTORE_TEST
```

### Physical Storage Backup

```mermaid
flowchart LR
    VBBACKUP["vbbackup"]
    RUNBACKUP["runbackup"]
    IMMICH["immich"]
    subgraph RESILIO_SYNC["~/resilio-sync"]
        subgraph BACKUP["backup"]
            BITWARDEN["bitwarden"]
            DOCS["docs"]
            IMMICH_DB_BACKUPS["immich-db-backups"]
            REPOS["repos"]
            SPOTIFY["spotify"]
            VIGILANT_BROCCOLI["vigilant-broccoli"]
        end
        subgraph BACKUP_MEDIA["backup-media"]
            BOOKS["books"]
            DJ_MUSIC_LIBRARY["dj-music-library"]
            MOVIES["movies"]
            SNES_ROMS["snes-roms"]
        end
    end
    subgraph DRIVE["Selected drive"]
        DRIVE_BACKUP["backup"]
        DRIVE_BACKUP_MEDIA["backup-media"]
    end
    VBBACKUP --> BITWARDEN
    VBBACKUP --> REPOS
    VBBACKUP --> SPOTIFY
    VBBACKUP --> VIGILANT_BROCCOLI
    IMMICH --> IMMICH_DB_BACKUPS
    RUNBACKUP --> BACKUP
    RUNBACKUP --> BACKUP_MEDIA
    BACKUP --> DRIVE_BACKUP
    BACKUP_MEDIA --> DRIVE_BACKUP_MEDIA
```
