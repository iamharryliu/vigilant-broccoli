terraform {
  required_version = "~> 1.14.0"

  # The bucket holds this root's state, so scripts/bootstrap-tf-state-bucket.sh
  # creates it and its IAM instead of this root.
  backend "gcs" {
    bucket = "vigilant-broccoli-tf-state"
    prefix = "infrastructure"
  }

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
    github = {
      source  = "integrations/github"
      version = "~> 6.0"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
    oci = {
      source  = "oracle/oci"
      version = "~> 6.0"
    }
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.0"
    }
    time = {
      source  = "hashicorp/time"
      version = "~> 0.11"
    }
    supabase = {
      source  = "supabase/supabase"
      version = "~> 1.10"
    }
  }
}

provider "google" {
  project = "vigilant-broccoli"
  region  = var.region
  zone    = var.zone
}

provider "github" {
  owner = var.github_owner
}

provider "cloudflare" {}

provider "oci" {
  config_file_profile = "DEFAULT"
  region              = "ca-toronto-1"
}

provider "aws" {
  region  = var.aws_region
  profile = var.aws_profile
}

# Reads SUPABASE_ACCESS_TOKEN from env (personal access token from
# supabase.com/dashboard/account/tokens, not a project API key).
provider "supabase" {}

locals {
  oci_config       = file("~/.oci/config")
  oci_tenancy_ocid = regex("tenancy=(ocid1\\.tenancy\\.[^\n]+)", local.oci_config)[0]

  # A staged upload is consumed within one request, so a day is generous.
  r2_staging_expiry_seconds = 86400

  hearth_r2_cors_origins = [
    "http://localhost:3000",
    "http://localhost:4200",
    "https://staging-hearth.vercel.app",
    "https://staging-hearth.${var.vigilant_broccoli_domain}",
    "https://production-hearth.vercel.app",
    "https://hearth.${var.vigilant_broccoli_domain}",
  ]
}

data "google_compute_image" "vb_vm" {
  family  = "vb-vm"
  project = "vigilant-broccoli"
}

resource "google_compute_instance" "vb_free_vm" {
  name                      = "vb-free-vm"
  machine_type              = "e2-micro" # Free tier eligible
  zone                      = var.zone
  allow_stopping_for_update = true

  metadata = {
    ssh-keys       = "harryliu:ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAACAQCdsUNm7YC0dLJ5zNDCNsLcT1c/ff6C/1i0IhAbqKXNGfT5ObXmTtnBOuH1UnTnRGIAr52agN6l5VMx62r90OsCh0+zbvTDSl7dWPvvXOwCXKrftuSKTH84r6gYsRiDGuh6j3zpfokCg1yJlcryp2Dgs1ua26DZm301NXkEaB9MSWYZzgeFv9fmWTgvCXpIHsRnSKV8PINDA3Ouavz1T6uqbAeNL71NVBwEqHlPDWtzGryQdbIS6tA2ufKB8KZSHCZjuORwm8K8Jaf6FIywMOx/3rKOl6u85pI7//D1TORP/pnt1Hn9Wd/QCwtL+J4nhv4eqHtarRpJXtyK7e1c/7Ga8FU/BjNodzA+Sfm5yDg+LZfBcxBVh+8KTCNc1QrmcmhVoPKEh9luG/v/5A8DpuzaG6Wr/c2YKVCU4MU+POFAP94D2M+MgvbHdMDj57oTtqHrNnY97A06LuLpouqmZ6ZG8imbV3pj+UpogpDvJCxZ+iF0+8LJaNnkRzZ84G+hBl5xgQ+JhQ5V7uLYUi0w8D+SwFTTxflTeDBmVgcqPB5TY3tvOasbFIDIP4xCLlPq1J0EaTaESNtfCC7nZPXPjjfjPzKrE56Ne0OLQQdvn1OALvYgSFl58rkSYj1M0esAbQYxfhMzpHovr49wShGg8F+ipCqMRRtzwDbN6fd84M5nTw== harryliu@Harrys-MacBook-Pro.local"
    enable-oslogin = "true"
  }

  boot_disk {
    initialize_params {
      image = data.google_compute_image.vb_vm.self_link
      size  = 30
      type  = "pd-standard"
    }
  }

  network_interface {
    network = "default"
    access_config {}
  }

  tags = ["wireguard"]

  service_account {
    email = google_service_account.vb_free_vm.email
    scopes = [
      "https://www.googleapis.com/auth/cloud-platform",
    ]
  }

  # Vault auto-unseals through KMS as soon as the VM restarts onto this SA, and
  # a replacement VM's first boot reads its secrets, so grant both beforehand.
  depends_on = [
    google_kms_crypto_key_iam_member.vault_unseal,
    google_kms_crypto_key_iam_member.vault_unseal_viewer,
    google_secret_manager_secret_iam_member.vb_free_vm_secret_accessor,
  ]
}

resource "google_compute_firewall" "wireguard" {
  name    = "allow-wireguard-access"
  network = "default"

  direction = "INGRESS"
  priority  = 1000

  allow {
    protocol = "udp"
    ports    = ["51820"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["wireguard"]
}

resource "google_compute_firewall" "allow_iap_ssh" {
  name    = "allow-iap-ssh"
  network = "default"

  direction = "INGRESS"
  priority  = 1000

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = ["35.235.240.0/20"]
  target_tags   = ["wireguard", "packer-build"]
}

data "google_project" "project" {
}

# Data Access audit logs (off by default, unlike always-on Admin Activity logs).
# These are the sensitive-data-read blind spots for this project: secret values,
# the Vault auto-unseal KMS key, and the backup bucket (which holds every DB dump
# and repo/Gitea backup). Admin Activity — IAM changes, SA key creation, and
# GenerateAccessToken impersonation — is already logged for free, so no config is
# needed for those. Scoped per service (not allServices) to keep ingestion low;
# all three are low-volume here (a few reads per CI run / per Vault restart) and
# well within the 50 GiB/project/month Cloud Logging free tier.
resource "google_project_iam_audit_config" "secretmanager" {
  project = data.google_project.project.project_id
  service = "secretmanager.googleapis.com"
  audit_log_config {
    log_type = "DATA_READ"
  }
  audit_log_config {
    log_type = "DATA_WRITE"
  }
}

resource "google_project_iam_audit_config" "cloudkms" {
  project = data.google_project.project.project_id
  service = "cloudkms.googleapis.com"
  audit_log_config {
    log_type = "DATA_READ"
  }
  audit_log_config {
    log_type = "DATA_WRITE"
  }
}

resource "google_project_iam_audit_config" "storage" {
  project = data.google_project.project.project_id
  service = "storage.googleapis.com"
  audit_log_config {
    log_type = "DATA_READ"
  }
  audit_log_config {
    log_type = "DATA_WRITE"
  }
}

resource "google_project_service" "iamcredentials" {
  service            = "iamcredentials.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "iap" {
  service            = "iap.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "secretmanager" {
  service            = "secretmanager.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "cloudkms" {
  service            = "cloudkms.googleapis.com"
  disable_on_destroy = false
}

resource "google_kms_key_ring" "vault" {
  name     = "vault-keyring"
  location = var.region

  depends_on = [google_project_service.cloudkms]
}

resource "google_kms_crypto_key" "vault_unseal" {
  name     = "vault-unseal-key"
  key_ring = google_kms_key_ring.vault.id

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_kms_crypto_key_iam_member" "vault_unseal" {
  crypto_key_id = google_kms_crypto_key.vault_unseal.id
  role          = "roles/cloudkms.cryptoKeyEncrypterDecrypter"
  member        = "serviceAccount:${google_service_account.vb_free_vm.email}"
}

# Vault's gcpckms seal calls cryptoKeys.get at startup, which EncrypterDecrypter
# lacks; without it vault.service exits with IAM_PERMISSION_DENIED and never
# listens. The default compute SA only got it through project-level editor.
resource "google_kms_crypto_key_iam_member" "vault_unseal_viewer" {
  crypto_key_id = google_kms_crypto_key.vault_unseal.id
  role          = "roles/cloudkms.viewer"
  member        = "serviceAccount:${google_service_account.vb_free_vm.email}"
}

resource "google_iam_workload_identity_pool" "github_actions" {
  workload_identity_pool_id = "github-actions"
  display_name              = "GitHub Actions Pool"
  description               = "Workload Identity Pool for GitHub Actions"
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github_actions.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub provider"
  description                        = "OIDC identity pool provider for GitHub Actions"

  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.actor"      = "assertion.actor"
    "attribute.repository" = "assertion.repository"
    "attribute.aud"        = "assertion.aud"
  }

  # This SA still holds real privilege (compute.instanceAdmin.v1,
  # storage.objectAdmin on the backup bucket, secretAccessor on a handful of
  # secrets). Any branch can run workflow YAML it adds or edits, so allowing
  # every non-PR event would let branch pushes or dispatches impersonate this
  # SA and reach that access. Only workflow code merged to main may
  # present it; PR merge refs and all other refs are refused. PR workflows
  # use narrow, per-workflow providers instead (github-pr-check in
  # github-actions-pr-check.tf, github-deploy-preview in
  # github-actions-deploy-preview.tf).
  attribute_condition = "assertion.repository == '${var.github_owner}/${var.github_repo}' && assertion.ref == 'refs/heads/main'"

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account" "github_actions" {
  account_id   = "github-actions"
  display_name = "GitHub Actions"
  description  = "Service account for GitHub Actions workflows"
}

resource "google_project_iam_member" "github_actions_compute" {
  project = data.google_project.project.project_id
  role    = "roles/compute.instanceAdmin.v1"
  member  = "serviceAccount:${google_service_account.github_actions.email}"
}

resource "google_project_iam_member" "github_actions_iap" {
  project = data.google_project.project.project_id
  role    = "roles/iap.tunnelResourceAccessor"
  member  = "serviceAccount:${google_service_account.github_actions.email}"
}

resource "google_service_account_iam_member" "github_actions_workload_identity" {
  service_account_id = google_service_account.github_actions.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/projects/${data.google_project.project.number}/locations/global/workloadIdentityPools/${google_iam_workload_identity_pool.github_actions.workload_identity_pool_id}/attribute.repository/${var.github_owner}/${var.github_repo}"
}

resource "google_project_iam_member" "github_actions_oslogin" {
  project = data.google_project.project.project_id
  role    = "roles/compute.osLogin"
  member  = "serviceAccount:${google_service_account.github_actions.email}"
}

# No roles/editor, roles/iam.serviceAccountAdmin, or
# roles/iam.workloadIdentityPoolAdmin here: Terraform applies run locally
# (pnpm tf:apply), so CI never creates/modifies GCP resources or IAM
# bindings. No project-wide secretAccessor either — grant it per secret,
# scoped to what workflows actually read directly from Secret Manager
# (everything else CI needs comes from Vault instead).

resource "google_secret_manager_secret_iam_member" "github_actions_secret_accessor_vault_cf_access_client_id" {
  secret_id = google_secret_manager_secret.vault_cf_access_client_id.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.github_actions.email}"
}

resource "google_secret_manager_secret_iam_member" "github_actions_secret_accessor_vault_cf_access_client_secret" {
  secret_id = google_secret_manager_secret.vault_cf_access_client_secret.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.github_actions.email}"
}

resource "google_secret_manager_secret" "wg_server_private_key" {
  secret_id = "VB_VM_WG_SERVER_PRIVATE_KEY"

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

resource "google_secret_manager_secret" "wg_server_public_key" {
  secret_id = "VB_VM_WG_SERVER_PUBLIC_KEY"

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

resource "google_secret_manager_secret" "wg_personal_mbp_public_key" {
  secret_id = "VB_VM_WG_PERSONAL_MBP_PUBLIC_KEY"

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

resource "google_secret_manager_secret_version" "wg_personal_mbp_public_key" {
  secret      = google_secret_manager_secret.wg_personal_mbp_public_key.id
  secret_data = "zV7buy0SHw1W4XozJzPdtixRec8Y44XxoX5pKSkNbFc="
}

resource "google_secret_manager_secret" "vault_unseal_keys" {
  secret_id = "VB_VM_VAULT_UNSEAL_KEYS"

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

resource "google_secret_manager_secret" "vault_root_token" {
  secret_id = "VB_VM_VAULT_ROOT_TOKEN"

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

resource "random_password" "rabbitmq_password" {
  length  = 32
  special = false
}

resource "random_password" "shared_app_token" {
  length  = 48
  special = false
}

resource "tls_private_key" "oci_vm_ci_ssh" {
  algorithm = "ED25519"
}

resource "tls_private_key" "rabbitmq_ca" {
  algorithm = "RSA"
  rsa_bits  = 4096
}

resource "tls_self_signed_cert" "rabbitmq_ca" {
  private_key_pem = tls_private_key.rabbitmq_ca.private_key_pem

  subject {
    common_name  = "vigilant-broccoli-rabbitmq-ca"
    organization = "vigilant-broccoli"
  }

  validity_period_hours = 87600 # 10 years
  is_ca_certificate     = true

  allowed_uses = [
    "cert_signing",
    "crl_signing",
    "key_encipherment",
    "digital_signature",
  ]
}

resource "tls_private_key" "rabbitmq" {
  algorithm = "RSA"
  rsa_bits  = 2048
}

resource "tls_cert_request" "rabbitmq" {
  private_key_pem = tls_private_key.rabbitmq.private_key_pem

  subject {
    common_name = "rabbitmq"
  }

  dns_names    = ["rabbitmq", "localhost"]
  ip_addresses = ["127.0.0.1"]
}

resource "tls_locally_signed_cert" "rabbitmq" {
  cert_request_pem   = tls_cert_request.rabbitmq.cert_request_pem
  ca_private_key_pem = tls_private_key.rabbitmq_ca.private_key_pem
  ca_cert_pem        = tls_self_signed_cert.rabbitmq_ca.cert_pem

  validity_period_hours = 8760 # 1 year

  allowed_uses = [
    "key_encipherment",
    "digital_signature",
    "server_auth",
  ]
}



resource "google_storage_bucket" "backup" {
  name          = "vigilant-broccoli-backup"
  location      = var.region
  storage_class = "STANDARD"
  force_destroy = false

  versioning {
    enabled = false
  }

  lifecycle_rule {
    condition {
      age = 90
    }
    action {
      type = "Delete"
    }
  }

  lifecycle_rule {
    condition {
      days_since_noncurrent_time = 7
    }
    action {
      type = "Delete"
    }
  }
}

resource "google_storage_bucket_iam_member" "github_actions_backup" {
  bucket = google_storage_bucket.backup.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.github_actions.email}"
}

resource "google_storage_bucket" "storage_buckets" {
  name          = "vb-storage-bucket"
  location      = var.region
  storage_class = "STANDARD"
  force_destroy = false
}

resource "google_service_account" "gcs_manager" {
  account_id   = "gcs-manager"
  display_name = "GCS Manager"
  description  = "Service account for managing GCS buckets"
}

resource "google_storage_bucket_iam_member" "gcs_manager" {
  bucket = google_storage_bucket.storage_buckets.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.gcs_manager.email}"
}

resource "time_rotating" "gcs_manager_key" {
  rotation_days = 30
}

resource "google_service_account_key" "gcs_manager" {
  service_account_id = google_service_account.gcs_manager.name

  keepers = {
    rotation_time = time_rotating.gcs_manager_key.rotation_rfc3339
  }
}

resource "google_project_service" "calendar" {
  service            = "calendar-json.googleapis.com"
  disable_on_destroy = false
}

# Owns its own calendars (created via the Calendar API, then shared back to a
# personal account) rather than impersonating a user — personal Gmail accounts
# have no Workspace domain to grant domain-wide delegation over.
resource "google_service_account" "google_calendar_manager" {
  account_id   = "google-calendar-manager"
  display_name = "Google Calendar Manager"
  description  = "Service account for managing Google Calendar events and calendars"
}

resource "time_rotating" "google_calendar_manager_key" {
  rotation_days = 30
}

resource "google_service_account_key" "google_calendar_manager" {
  service_account_id = google_service_account.google_calendar_manager.name

  keepers = {
    rotation_time = time_rotating.google_calendar_manager_key.rotation_rfc3339
  }
}

resource "cloudflare_r2_bucket" "vigilant_broccoli" {
  account_id = var.cloudflare_account_id
  name       = "vigilant-broccoli"
  location   = "ENAM"
}

resource "cloudflare_r2_bucket" "storage_buckets" {
  account_id = var.cloudflare_account_id
  name       = "storage-buckets"
  location   = "ENAM"
}

resource "cloudflare_r2_bucket" "vibecheck" {
  account_id = var.cloudflare_account_id
  name       = "vibecheck-bucket"
  location   = "ENAM"
}

# Private buckets for hearth's home-docs and where-is features. Never give
# either a public r2.dev hostname: that makes every object fetchable by anyone
# with the key, bypassing the app's short-lived presigned download URLs.
resource "cloudflare_r2_bucket" "home_docs" {
  account_id = var.cloudflare_account_id
  name       = "home-docs"
  location   = "ENAM"
}

resource "cloudflare_r2_bucket_cors" "home_docs" {
  account_id  = var.cloudflare_account_id
  bucket_name = cloudflare_r2_bucket.home_docs.name

  rules = [
    {
      allowed = {
        methods = ["PUT"]
        origins = local.hearth_r2_cors_origins
        headers = ["Content-Type"]
      }
    }
  ]
}

# Browser uploads land on a staging key first, and the server only deletes them
# once it has copied them to their final key. Abandoning an upload — closing the
# tab, a crash, cancelling the form after the AI parse — leaves the staged
# object behind forever, so expire anything left under the staging prefixes.
resource "cloudflare_r2_bucket_lifecycle" "home_docs" {
  account_id  = var.cloudflare_account_id
  bucket_name = cloudflare_r2_bucket.home_docs.name

  # The API returns rules sorted by id; any other order replans forever.
  rules = [
    {
      id      = "expire-abandoned-doc-staging"
      enabled = true
      conditions = {
        prefix = "staging/docs/"
      }
      delete_objects_transition = {
        condition = {
          type    = "Age"
          max_age = local.r2_staging_expiry_seconds
        }
      }
    },
    {
      id      = "expire-abandoned-receipt-staging"
      enabled = true
      conditions = {
        prefix = "receipts/staging/"
      }
      delete_objects_transition = {
        condition = {
          type    = "Age"
          max_age = local.r2_staging_expiry_seconds
        }
      }
    }
  ]
}

# Second, independent copy of everything cron-backup writes to
# google_storage_bucket.backup, so a GCP account or billing problem cannot lose
# every backup at once. Private: never give it a public r2.dev hostname.
resource "cloudflare_r2_bucket" "backup" {
  account_id = var.cloudflare_account_id
  name       = "vigilant-broccoli-backup"
  location   = "ENAM"
}

resource "cloudflare_r2_bucket_lifecycle" "backup" {
  account_id  = var.cloudflare_account_id
  bucket_name = cloudflare_r2_bucket.backup.name

  # Mirrors the GCS backup bucket's age = 90 delete rule; cron-backup itself
  # prunes each prefix to the last 7.
  rules = [
    {
      id      = "expire-old-backups"
      enabled = true

      conditions = {
        prefix = ""
      }

      delete_objects_transition = {
        condition = {
          type    = "Age"
          max_age = 90 * 86400
        }
      }

      abort_multipart_uploads_transition = {
        condition = {
          type    = "Age"
          max_age = 86400
        }
      }
    }
  ]
}

data "cloudflare_account_api_token_permission_groups_list" "all" {
  account_id = var.cloudflare_account_id
}

locals {
  backup_r2_permission_group_ids = [
    for group in data.cloudflare_account_api_token_permission_groups_list.all.result : group.id
    if contains(["Workers R2 Storage Bucket Item Read", "Workers R2 Storage Bucket Item Write"], group.name)
  ]
  tunnel_check_permission_group_ids = [
    for group in data.cloudflare_account_api_token_permission_groups_list.all.result : group.id
    if contains(["Cloudflare Tunnel Read", "Access: Service Tokens Read"], group.name)
  ]
}

# Read-only token for cron-check-cloudflare-tunnels, which lists tunnel health
# and Access service-token expiries. post-apply.sh syncs it to Vault as
# CLOUDFLARE_TUNNEL_CHECK_API_TOKEN.
resource "cloudflare_account_token" "tunnel_check" {
  account_id = var.cloudflare_account_id
  name       = "vigilant-broccoli tunnel and Access service token read"

  policies = [{
    effect            = "allow"
    permission_groups = [for id in sort(local.tunnel_check_permission_group_ids) : { id = id }]
    resources = jsonencode({
      "com.cloudflare.api.account.${var.cloudflare_account_id}" = "*"
    })
  }]

  lifecycle {
    precondition {
      condition     = length(local.tunnel_check_permission_group_ids) == 2
      error_message = "Expected both Cloudflare Tunnel Read and Access: Service Tokens Read permission groups; Cloudflare may have renamed them."
    }
  }
}

# Scoped to the backup bucket alone rather than reusing bucket-service's
# account-wide CLOUDFLARE_R2_* keys. Its S3 credentials are derived from it
# (access key id = token id, secret = SHA-256 of the value) by post-apply.sh,
# which syncs them to Vault as BACKUP_R2_ACCESS_KEY_ID / BACKUP_R2_SECRET_ACCESS_KEY.
resource "cloudflare_account_token" "backup_r2" {
  account_id = var.cloudflare_account_id
  name       = "vigilant-broccoli-backup R2 object read/write"

  policies = [{
    effect            = "allow"
    permission_groups = [for id in sort(local.backup_r2_permission_group_ids) : { id = id }]
    resources = jsonencode({
      "com.cloudflare.edge.r2.bucket.${var.cloudflare_account_id}_default_${cloudflare_r2_bucket.backup.name}" = "*"
    })
  }]

  lifecycle {
    precondition {
      condition     = length(local.backup_r2_permission_group_ids) == 2
      error_message = "Expected both Workers R2 Storage Bucket Item Read and Write permission groups; Cloudflare may have renamed them."
    }
  }
}

resource "cloudflare_r2_bucket" "where_is" {
  account_id = var.cloudflare_account_id
  name       = "where-is"
  location   = "ENAM"
}

resource "cloudflare_r2_bucket_lifecycle" "where_is" {
  account_id  = var.cloudflare_account_id
  bucket_name = cloudflare_r2_bucket.where_is.name

  rules = [
    {
      id      = "expire-abandoned-where-is-staging"
      enabled = true
      conditions = {
        prefix = "staging/where-is/"
      }
      delete_objects_transition = {
        condition = {
          type    = "Age"
          max_age = local.r2_staging_expiry_seconds
        }
      }
    }
  ]
}

resource "cloudflare_r2_bucket_cors" "where_is" {
  account_id  = var.cloudflare_account_id
  bucket_name = cloudflare_r2_bucket.where_is.name

  rules = [
    {
      allowed = {
        methods = ["PUT"]
        origins = local.hearth_r2_cors_origins
        headers = ["Content-Type"]
      }
    }
  ]
}
