# leetcode.vigilant-broccoli.app — Cloudflare Pages site (project + deploys owned by the
# `deploy` workflow's deploy-apps job via wrangler). Points at the
# production-leetcode-react project. Terraform owns the custom domain and its DNS.
# Public solutions — no Access gating.
# The vigilant-broccoli.app zone is a separate Cloudflare zone, looked up by name
# in cloudflare-vigilant-broccoli-app.tf. The old harryliu.dev host and the pre-rename
# vigilant-broccoli.app host, with their records and Pages domains, are removed with no redirect.

resource "cloudflare_pages_domain" "leetcode" {
  account_id   = var.cloudflare_account_id
  project_name = var.leetcode_pages_project
  name         = local.vb_app_domains.leetcode
}

resource "cloudflare_dns_record" "leetcode" {
  zone_id = data.cloudflare_zones.vigilant_broccoli.result[0].id
  name    = local.vb_app_domains.leetcode
  content = var.leetcode_pages_subdomain
  type    = "CNAME"
  ttl     = 1
  proxied = true
}
