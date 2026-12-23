resource "oci_core_vcn" "code_server_vcn" {
  compartment_id = local.oci_tenancy_ocid
  cidr_block     = "10.2.0.0/16"
  display_name   = "code-server-vcn"
  dns_label      = "codeservervcn"
}

resource "oci_core_internet_gateway" "code_server_igw" {
  compartment_id = local.oci_tenancy_ocid
  vcn_id         = oci_core_vcn.code_server_vcn.id
  display_name   = "code-server-igw"
  enabled        = true
}

resource "oci_core_route_table" "code_server_public_rt" {
  compartment_id = local.oci_tenancy_ocid
  vcn_id         = oci_core_vcn.code_server_vcn.id
  display_name   = "code-server-public-rt"

  route_rules {
    destination       = "0.0.0.0/0"
    network_entity_id = oci_core_internet_gateway.code_server_igw.id
  }
}

resource "oci_core_security_list" "code_server_sl" {
  compartment_id = local.oci_tenancy_ocid
  vcn_id         = oci_core_vcn.code_server_vcn.id
  display_name   = "code-server-security-list"

  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # No tcp/22: SSH rides cloudflare_zero_trust_tunnel_cloudflared.code_server
  # behind Access (`cloudflared access ssh`), as on grafana-vm and immich-vm.

  # 80/443 restricted to Cloudflare so Access can't be bypassed via direct IP
  dynamic "ingress_security_rules" {
    for_each = data.cloudflare_ip_ranges.cloudflare.ipv4_cidrs
    content {
      protocol = "6"
      source   = ingress_security_rules.value
      tcp_options {
        min = 80
        max = 80
      }
    }
  }

  dynamic "ingress_security_rules" {
    for_each = data.cloudflare_ip_ranges.cloudflare.ipv4_cidrs
    content {
      protocol = "6"
      source   = ingress_security_rules.value
      tcp_options {
        min = 443
        max = 443
      }
    }
  }
}

resource "oci_core_subnet" "code_server_public_subnet" {
  compartment_id    = local.oci_tenancy_ocid
  vcn_id            = oci_core_vcn.code_server_vcn.id
  cidr_block        = "10.2.1.0/24"
  display_name      = "code-server-public-subnet"
  dns_label         = "codeserversub"
  route_table_id    = oci_core_route_table.code_server_public_rt.id
  security_list_ids = [oci_core_security_list.code_server_sl.id]
}

resource "random_password" "code_server_password" {
  length  = 32
  special = false
}

resource "oci_core_instance" "code_server" {
  compartment_id      = local.oci_tenancy_ocid
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[0].name
  display_name        = "code-server-vm"
  shape               = "VM.Standard.A1.Flex"

  shape_config {
    ocpus         = 2
    memory_in_gbs = 14
  }

  source_details {
    source_type             = "image"
    source_id               = data.oci_core_images.ubuntu_arm.images[0].id
    boot_volume_size_in_gbs = 50
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.code_server_public_subnet.id
    assign_public_ip = true
  }

  metadata = {
    # The CI key (same as the Gitea/socket VMs) lets
    # cron-refresh-code-server-github-token.yml SSH in (through the tunnel,
    # with the code_server_ssh_ci service token) to drop a 1-hour GitHub App
    # token, so the App's private key never reaches this VM.
    ssh_authorized_keys = "${var.ssh_public_key}${tls_private_key.oci_vm_ci_ssh.public_key_openssh}"
    user_data = base64encode(templatefile("${path.module}/cloud-init-code-server.yaml", {
      code_server_domain       = var.code_server_domain
      web_terminal_domain      = var.web_terminal_domain
      web_terminal_aud         = cloudflare_zero_trust_access_application.web_terminal.aud
      access_team_domain       = var.access_team_domain
      code_server_image        = var.code_server_image
      code_server_password     = random_password.code_server_password.result
      code_server_origin_cert  = cloudflare_origin_ca_certificate.code_server.certificate
      code_server_origin_key   = tls_private_key.code_server_origin.private_key_pem
      claude_code_oauth_token  = var.claude_code_oauth_token
      code_server_tunnel_token = data.cloudflare_zero_trust_tunnel_cloudflared_token.code_server.token
    }))
  }
}

resource "tls_private_key" "code_server_origin" {
  algorithm = "RSA"
  rsa_bits  = 2048
}

resource "tls_cert_request" "code_server_origin" {
  private_key_pem = tls_private_key.code_server_origin.private_key_pem

  subject {
    common_name = var.code_server_domain
  }
}

# 15-year Cloudflare Origin CA cert — replaces ACME, which can't complete behind Access
resource "cloudflare_origin_ca_certificate" "code_server" {
  csr                = tls_cert_request.code_server_origin.cert_request_pem
  hostnames          = [var.code_server_domain, var.web_terminal_domain]
  request_type       = "origin-rsa"
  requested_validity = 5475
}

resource "cloudflare_dns_record" "code_server" {
  zone_id = data.cloudflare_zones.vigilant_broccoli.result[0].id
  name    = var.code_server_domain
  content = oci_core_instance.code_server.public_ip
  type    = "A"
  ttl     = 1
  proxied = true
}

data "cloudflare_ip_ranges" "cloudflare" {}

resource "cloudflare_zero_trust_access_policy" "code_server" {
  account_id = var.cloudflare_account_id
  name       = "code-server-allow-owner"
  decision   = "allow"
  include    = [for email in var.code_server_allowed_emails : { email = { email = email } }]
}

# Non-identity service token so cron-health-check can probe the code-server
# origin (/healthz) instead of only ever hitting the Access login page. Without
# this an unauthenticated probe returns 200 from the Access edge even when the
# VM is dead. Token is synced to Vault by post-apply.sh (CODE_SERVER_CF_ACCESS_*).
resource "cloudflare_zero_trust_access_service_token" "code_server_ci" {
  account_id = var.cloudflare_account_id
  name       = "code-server-ci"

  # Same service_token_in_use constraint as vault_ci (cloudflare-vault.tf).
  lifecycle {
    create_before_destroy = true
  }
}

resource "cloudflare_zero_trust_access_policy" "code_server_ci" {
  account_id = var.cloudflare_account_id
  name       = "code-server-allow-ci-service-token"
  decision   = "non_identity"
  include = [{
    service_token = { token_id = cloudflare_zero_trust_access_service_token.code_server_ci.id }
  }]
}

resource "cloudflare_zero_trust_access_application" "code_server" {
  account_id       = var.cloudflare_account_id
  name             = "code-server"
  domain           = var.code_server_domain
  type             = "self_hosted"
  session_duration = "24h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.code_server.id
      precedence = 1
    },
    {
      id         = cloudflare_zero_trust_access_policy.code_server_ci.id
      precedence = 2
    },
  ]
}

resource "cloudflare_dns_record" "web_terminal" {
  zone_id = data.cloudflare_zones.vigilant_broccoli.result[0].id
  name    = var.web_terminal_domain
  content = oci_core_instance.code_server.public_ip
  type    = "A"
  ttl     = 1
  proxied = true
}

# Owner only, no CI service token: the terminal is a root-equivalent shell and
# nothing automated needs to reach it.
resource "cloudflare_zero_trust_access_policy" "web_terminal" {
  account_id = var.cloudflare_account_id
  name       = "web-terminal-allow-owner"
  decision   = "allow"
  include    = [for email in var.code_server_allowed_emails : { email = { email = email } }]
}

resource "cloudflare_zero_trust_access_application" "web_terminal" {
  account_id       = var.cloudflare_account_id
  name             = "web-terminal"
  domain           = var.web_terminal_domain
  type             = "self_hosted"
  session_duration = "4h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.web_terminal.id
      precedence = 1
    },
  ]
}

# SSH only: code.* and shell.* keep their proxied A records through Caddy, so
# this tunnel carries just the ssh:// ingress and port 22 stays closed.
resource "cloudflare_zero_trust_tunnel_cloudflared" "code_server" {
  account_id = var.cloudflare_account_id
  name       = "code-server"
  config_src = "cloudflare"
}

data "cloudflare_zero_trust_tunnel_cloudflared_token" "code_server" {
  account_id = var.cloudflare_account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.code_server.id
}

resource "cloudflare_zero_trust_tunnel_cloudflared_config" "code_server" {
  account_id = var.cloudflare_account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.code_server.id

  config = {
    ingress = [
      {
        hostname = var.code_server_ssh_domain
        # The host's sshd via `extra_hosts` host-gateway in
        # cloud-init-code-server.yaml, as for grafana's SSH ingress.
        service = "ssh://host.docker.internal:22"
      },
      {
        service = "http_status:404"
      }
    ]
  }
}

resource "cloudflare_dns_record" "code_server_ssh" {
  zone_id = data.cloudflare_zones.vigilant_broccoli.result[0].id
  name    = var.code_server_ssh_domain
  content = "${cloudflare_zero_trust_tunnel_cloudflared.code_server.id}.cfargotunnel.com"
  type    = "CNAME"
  ttl     = 1
  proxied = true
}

# Separate from code_server_ci (HTTP health probe) so the SSH grant can be
# rotated or revoked on its own. Synced to Vault by post-apply.sh as
# CODE_SERVER_SSH_CF_ACCESS_* for cron-refresh-code-server-github-token.yml.
resource "cloudflare_zero_trust_access_service_token" "code_server_ssh_ci" {
  account_id = var.cloudflare_account_id
  name       = "code-server-ssh-ci"

  # Same service_token_in_use constraint as vault_ci (cloudflare-vault.tf).
  lifecycle {
    create_before_destroy = true
  }
}

resource "cloudflare_zero_trust_access_policy" "code_server_ssh_ci" {
  account_id = var.cloudflare_account_id
  name       = "code-server-ssh-allow-ci-service-token"
  decision   = "non_identity"
  include = [{
    service_token = { token_id = cloudflare_zero_trust_access_service_token.code_server_ssh_ci.id }
  }]
}

resource "cloudflare_zero_trust_access_application" "code_server_ssh" {
  account_id       = var.cloudflare_account_id
  name             = "code-server-ssh"
  domain           = var.code_server_ssh_domain
  type             = "self_hosted"
  session_duration = "24h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.code_server.id
      precedence = 1
    },
    {
      id         = cloudflare_zero_trust_access_policy.code_server_ssh_ci.id
      precedence = 2
    },
  ]
}
