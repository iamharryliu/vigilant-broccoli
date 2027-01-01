# Dedicated identities for the Vault/WireGuard VM and its Packer image builds.
# Both used to run as the default compute SA, which held project-wide
# secretAccessor and the Vault unseal KMS grant, so RCE on any VM (including a
# transient Packer build VM) yielded the Vault root token and WireGuard key.
# Instances keep the cloud-platform scope; these IAM grants do the limiting.

resource "google_service_account" "vb_free_vm" {
  account_id   = "vb-free-vm"
  display_name = "vb-free-vm (Vault + WireGuard VM)"
  description  = "Runtime identity of vb-free-vm: reads only its first-boot secrets and uses the Vault auto-unseal KMS key."
}

# Read once on first boot by wg-init.sh and cloudflared-init.sh (packer/scripts).
# VB_VM_WG_SERVER_PUBLIC_KEY, VB_VM_VAULT_ROOT_TOKEN and VB_VM_VAULT_UNSEAL_KEYS
# are only read by operators' gcloud, never on the VM.
resource "google_secret_manager_secret_iam_member" "vb_free_vm_secret_accessor" {
  for_each = {
    wg_server_private_key      = google_secret_manager_secret.wg_server_private_key.id
    wg_personal_mbp_public_key = google_secret_manager_secret.wg_personal_mbp_public_key.id
    cloudflared_tunnel_token   = google_secret_manager_secret.cloudflared_tunnel_token.id
  }

  secret_id = each.value
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.vb_free_vm.email}"
}

# Packer's build VM only installs packages from public repositories, so its
# identity holds no roles at all.
resource "google_service_account" "vb_vm_packer_build" {
  account_id   = "vb-vm-packer-build"
  display_name = "vb-vm Packer build VM"
  description  = "Attached to transient Packer build VMs (packer/vb-vm.pkr.hcl); no roles, no secret or KMS access."
}

# No workload runs as the default compute SA any more, but it kept the
# automatic project-level roles/editor grant, which Terraform does not manage.
# Deleted, it can be undeleted for 30 days only; re-enabling the Compute API
# does not recreate it, so give every future GCP workload (including services
# that default to it, such as Cloud Run or Cloud Build) its own SA. NONE keeps
# removing this block from resurrecting an editor-holding identity.
resource "google_project_default_service_accounts" "this" {
  project        = data.google_project.project.project_id
  action         = "DELETE"
  restore_policy = "NONE"
}
