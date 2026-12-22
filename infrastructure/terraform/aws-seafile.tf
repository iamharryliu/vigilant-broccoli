# Web traffic (drive, journal) reaches Caddy through the proxied A record, so
# 80/443 stay open to Cloudflare IPs only. SSH rides a separate outbound
# cloudflared tunnel behind Access (`cloudflared access ssh`, as in
# aws-grafana.tf), so port 22 is closed.
resource "aws_security_group" "seafile" {
  name        = "seafile-sg"
  description = "Seafile VM: 80/443 restricted to Cloudflare so Access cannot be bypassed via direct IP, SSH only through the cloudflared tunnel"

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = data.cloudflare_ip_ranges.cloudflare.ipv4_cidrs
  }

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = data.cloudflare_ip_ranges.cloudflare.ipv4_cidrs
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "seafile-sg"
  }
}

resource "random_password" "seafile_db_root_password" {
  length  = 32
  special = false
}

resource "random_password" "seafile_admin_password" {
  length  = 32
  special = false
}

# Dedicated non-root MySQL user for the seafile/ccnet/seahub DBs, required
# from Seafile Docker 12.0 onward (11.0.13 used the MySQL root user directly).
resource "random_password" "seafile_db_password" {
  length  = 32
  special = false
}

# Required from Seafile Docker 12.0 onward; must be >= 32 chars.
resource "random_password" "seafile_jwt_private_key" {
  length  = 40
  special = false
}

resource "random_password" "seafile_redis_password" {
  length  = 32
  special = false
}

# Seafile's files/DB live here, not on the boot disk, so they survive VM
# replacement (bumping var.ubuntu_ami forces a new instance, as does
# `pnpm seafile:replace`). cloud-init formats it only on first use, so
# re-provisioning reattaches existing data intact.
resource "aws_ebs_volume" "seafile_data" {
  availability_zone = "eu-north-1a"
  size              = 30
  type              = "gp3"
  encrypted         = true

  tags = {
    Name = "seafile-data"
  }
}

resource "aws_volume_attachment" "seafile_data" {
  device_name = "/dev/sdf"
  volume_id   = aws_ebs_volume.seafile_data.id
  instance_id = aws_instance.seafile.id
}

resource "aws_instance" "seafile" {
  ami                    = var.ubuntu_ami
  instance_type          = "t3.medium"
  vpc_security_group_ids = [aws_security_group.seafile.id]

  # Pinned so a replaced instance always lands in the same AZ as
  # aws_ebs_volume.seafile_data (EBS volumes can't cross AZs).
  availability_zone = "eu-north-1a"

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
    encrypted   = true
  }

  metadata_options {
    http_tokens = "required"
  }

  # aws_instance defaults this to false: a user_data-only change (no other
  # ForceNew attribute in the same apply) would otherwise sit in state without
  # ever reaching the running instance, since AWS doesn't re-run cloud-init on
  # a live boot. This VM is entirely cloud-init-driven, so any user_data edit
  # should always mean a fresh boot.
  user_data_replace_on_change = true

  # gzipped: the rendered cloud-init (origin cert and keys inlined) is close to EC2's
  # 16 KB user_data cap, and cloud-init decompresses gzip itself.
  user_data_base64 = base64gzip(templatefile("${path.module}/cloud-init-seafile.yaml", {
    seafile_ssh_keys          = split("\n", trimspace(var.ssh_public_key))
    seafile_domain            = var.seafile_domain
    seafile_origin_cert       = cloudflare_origin_ca_certificate.seafile.certificate
    seafile_origin_key        = tls_private_key.seafile_origin.private_key_pem
    seafile_db_root_password  = random_password.seafile_db_root_password.result
    seafile_db_password       = random_password.seafile_db_password.result
    seafile_jwt_private_key   = random_password.seafile_jwt_private_key.result
    seafile_redis_password    = random_password.seafile_redis_password.result
    seafile_admin_email       = var.seafile_admin_email
    seafile_admin_password    = random_password.seafile_admin_password.result
    journal_domain            = var.journal_domain
    journal_git_url           = var.journal_git_url
    journal_deploy_key        = tls_private_key.journal_deploy.private_key_openssh
    seafile_cloudflared_token = data.cloudflare_zero_trust_tunnel_cloudflared_token.seafile.token
  }))

  tags = {
    Name = "seafile-vm"
  }
}

# Keeps the public IP stable across user_data updates, which otherwise stop/start
# the instance and release the ephemeral IP back to AWS's pool.
resource "aws_eip" "seafile" {
  instance = aws_instance.seafile.id
  domain   = "vpc"

  tags = {
    Name = "seafile-eip"
  }
}

# Same purpose as grafana_vm_ip in aws-grafana.tf.
resource "github_actions_variable" "seafile_vm_ip" {
  repository    = github_repository.vigilant_broccoli.name
  variable_name = "SEAFILE_VM_IP"
  value         = aws_eip.seafile.public_ip
}

resource "tls_private_key" "seafile_origin" {
  algorithm = "RSA"
  rsa_bits  = 2048
}

resource "tls_cert_request" "seafile_origin" {
  private_key_pem = tls_private_key.seafile_origin.private_key_pem

  subject {
    common_name = var.seafile_domain
  }
}

# 15-year Cloudflare Origin CA cert — replaces ACME, which can't complete behind Access
resource "cloudflare_origin_ca_certificate" "seafile" {
  csr                = tls_cert_request.seafile_origin.cert_request_pem
  hostnames          = [var.seafile_domain, var.journal_domain]
  request_type       = "origin-rsa"
  requested_validity = 5475
}

resource "cloudflare_dns_record" "seafile" {
  zone_id = var.cloudflare_zone_id
  name    = var.seafile_domain
  content = aws_eip.seafile.public_ip
  type    = "A"
  ttl     = 1
  proxied = true
}

resource "cloudflare_zero_trust_access_policy" "seafile" {
  account_id = var.cloudflare_account_id
  name       = "seafile-allow-owner"
  decision   = "allow"
  include    = [for email in var.seafile_allowed_emails : { email = { email = email } }]
}

resource "cloudflare_zero_trust_access_application" "seafile" {
  account_id       = var.cloudflare_account_id
  name             = "seafile"
  domain           = var.seafile_domain
  type             = "self_hosted"
  session_duration = "24h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.seafile.id
      precedence = 1
    },
  ]
}

# SSH-only tunnel: drive and journal stay on the A record + Origin CA + Caddy
# path above, so the ingress carries no HTTP hostnames.
resource "cloudflare_zero_trust_tunnel_cloudflared" "seafile" {
  account_id = var.cloudflare_account_id
  name       = "seafile"
  config_src = "cloudflare"
}

data "cloudflare_zero_trust_tunnel_cloudflared_token" "seafile" {
  account_id = var.cloudflare_account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.seafile.id
}

resource "cloudflare_zero_trust_tunnel_cloudflared_config" "seafile" {
  account_id = var.cloudflare_account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.seafile.id

  config = {
    ingress = [
      {
        hostname = var.seafile_ssh_domain
        # The host's sshd via `extra_hosts` host-gateway in
        # cloud-init-seafile.yaml, as for grafana's SSH ingress.
        service = "ssh://host.docker.internal:22"
      },
      {
        service = "http_status:404"
      }
    ]
  }
}

resource "cloudflare_dns_record" "seafile_ssh" {
  zone_id = data.cloudflare_zones.vigilant_broccoli.result[0].id
  name    = var.seafile_ssh_domain
  content = "${cloudflare_zero_trust_tunnel_cloudflared.seafile.id}.cfargotunnel.com"
  type    = "CNAME"
  ttl     = 1
  proxied = true
}

# Owner-email only, no service token: nothing in CI SSHes into this VM.
resource "cloudflare_zero_trust_access_application" "seafile_ssh" {
  account_id       = var.cloudflare_account_id
  name             = "seafile-ssh"
  domain           = var.seafile_ssh_domain
  type             = "self_hosted"
  session_duration = "24h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.seafile.id
      precedence = 1
    },
  ]
}
