# Read-only GCP identity for cron-terraform-drift.yml, which runs
# `terraform plan` to catch drift between config, state, and the real world,
# and for cron-backup.yml, whose backup-terraform-state job pulls state the
# same way. Reusing it keeps that backup from ever holding state write access.
# google_service_account.github_actions in main.tf can't do this: it has no
# project-level read, so refreshing IAM bindings, WIF providers, KMS keys, or
# service accounts 403s. Rather than widen that SA (every push/dispatch
# workflow can assume it), this one carries viewer + securityReviewer and is
# only presentable through a provider whose attribute_condition pins
# job_workflow_ref to those two workflows on main.
#
# Secret payloads are the one read beyond metadata: refreshing a
# google_secret_manager_secret_version reads its value. Access is granted only
# on the secrets whose versions Terraform itself writes (so those values
# already sit in Terraform state, which this SA reads anyway through its
# objectViewer grant on the state bucket; that grant, set by
# scripts/bootstrap-tf-state-bucket.sh, is equivalent to reading every secret
# in state). Tier 0 secrets that Terraform only creates as empty
# containers (VB_VM_VAULT_ROOT_TOKEN, VB_VM_VAULT_UNSEAL_KEYS,
# VB_VM_WG_SERVER_PRIVATE_KEY) are not granted.

locals {
  tf_drift_workflow_refs = {
    for workflow in ["cron-terraform-drift.yml", "cron-backup.yml"] :
    workflow => "${var.github_owner}/${var.github_repo}/.github/workflows/${workflow}@refs/heads/main"
  }

  tf_drift_readable_secret_ids = {
    cloudflared_tunnel_token      = google_secret_manager_secret.cloudflared_tunnel_token.id
    vault_cf_access_client_id     = google_secret_manager_secret.vault_cf_access_client_id.id
    vault_cf_access_client_secret = google_secret_manager_secret.vault_cf_access_client_secret.id
    wg_personal_mbp_public_key    = google_secret_manager_secret.wg_personal_mbp_public_key.id
  }
}

resource "google_service_account" "github_actions_tf_drift" {
  account_id   = "github-actions-tf-drift"
  display_name = "GitHub Actions (Terraform drift detection)"
  description  = "Scoped to cron-terraform-drift.yml and cron-backup.yml on main via WIF job_workflow_ref; project read-only plus the Terraform-written secret versions."
}

resource "google_iam_workload_identity_pool_provider" "github_tf_drift" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github_actions.workload_identity_pool_id
  workload_identity_pool_provider_id = "github-tf-drift"
  display_name                       = "GitHub provider (tf drift)"
  description                        = "Same OIDC issuer as the 'github' provider, but the attribute_condition requires job_workflow_ref to be cron-terraform-drift.yml or cron-backup.yml on main."

  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.actor"      = "assertion.actor"
    "attribute.repository" = "assertion.repository"
    "attribute.aud"        = "assertion.aud"
    # Mapped so the SA binding below can key on it. The shared 'github' and
    # pr-check providers don't map this claim, so a token from either can
    # never match that binding even though all three share one pool.
    "attribute.job_workflow_ref" = "assertion.job_workflow_ref"
  }

  attribute_condition = "assertion.repository == '${var.github_owner}/${var.github_repo}' && assertion.job_workflow_ref in [${join(", ", [for ref in values(local.tf_drift_workflow_refs) : "'${ref}'"])}]"

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

# Bound to each allowed workflow's job_workflow_ref rather than the repository:
# GCP has no provider-scoped principal set, and a repository-wide binding
# would let any workflow in the repo presenting the broader 'github' provider
# impersonate this SA. Only the github_tf_drift provider maps this attribute,
# and its attribute_condition already pins it to these exact values.
resource "google_service_account_iam_member" "github_actions_tf_drift_workload_identity" {
  for_each = local.tf_drift_workflow_refs

  service_account_id = google_service_account.github_actions_tf_drift.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/projects/${data.google_project.project.number}/locations/global/workloadIdentityPools/${google_iam_workload_identity_pool.github_actions.workload_identity_pool_id}/attribute.job_workflow_ref/${each.value}"
}

moved {
  from = google_service_account_iam_member.github_actions_tf_drift_workload_identity
  to   = google_service_account_iam_member.github_actions_tf_drift_workload_identity["cron-terraform-drift.yml"]
}

resource "google_project_iam_member" "github_actions_tf_drift_project_read" {
  for_each = toset(["roles/viewer", "roles/iam.securityReviewer"])

  project = data.google_project.project.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.github_actions_tf_drift.email}"
}

resource "google_secret_manager_secret_iam_member" "github_actions_tf_drift_secret_accessor" {
  for_each = local.tf_drift_readable_secret_ids

  secret_id = each.value
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.github_actions_tf_drift.email}"
}

# Variables, not secrets: the provider path and SA email grant nothing without
# the attribute_condition above.
locals {
  tf_drift_variables = {
    TF_DRIFT_WIF_PROVIDER    = google_iam_workload_identity_pool_provider.github_tf_drift.name
    TF_DRIFT_SERVICE_ACCOUNT = google_service_account.github_actions_tf_drift.email
  }
}

resource "github_actions_variable" "tf_drift" {
  for_each      = local.tf_drift_variables
  repository    = github_repository.vigilant_broccoli.name
  variable_name = each.key
  value         = each.value
}
