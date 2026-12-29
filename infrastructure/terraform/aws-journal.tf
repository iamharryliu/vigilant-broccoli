# Read-only journal viewer served from seafile-vm (instance, security group and origin
# certificate live in aws-seafile.tf; the cloud-init Caddy block serves the files).
# Behind Cloudflare Access like drive.harryliu.dev, on the same Elastic IP.

# Read-only deploy key: the VM clones the Gitea journal repo with it. Register the
# public half (`terraform output journal_deploy_public_key`) on the repo by hand.
resource "tls_private_key" "journal_deploy" {
  algorithm = "ED25519"
}

resource "cloudflare_dns_record" "journal" {
  zone_id = var.cloudflare_zone_id
  name    = var.journal_domain
  content = aws_eip.seafile.public_ip
  type    = "A"
  ttl     = 1
  proxied = true
}

resource "cloudflare_zero_trust_access_policy" "journal" {
  account_id = var.cloudflare_account_id
  name       = "journal-allow-owner"
  decision   = "allow"
  include    = [for email in var.journal_allowed_emails : { email = { email = email } }]
}

resource "cloudflare_zero_trust_access_application" "journal" {
  account_id       = var.cloudflare_account_id
  name             = "journal"
  domain           = var.journal_domain
  type             = "self_hosted"
  session_duration = "24h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.journal.id
      precedence = 1
    },
  ]
}
