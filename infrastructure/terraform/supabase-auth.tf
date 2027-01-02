# Shared Supabase project ("vb-supabase", ref jrdosjjgmsoodpjmjqxx) backing
# Google-provider auth for hearth, employee-handler-ui, small-business-next,
# and local-manager-next, plus hearth's Postgres DB. Within `auth`, only the
# fields set below are managed — every other auth setting (mailer templates,
# MFA, rate limits, etc.) stays dashboard-managed and untouched by apply. The
# other top-level blocks (api/database/network/storage) mirror live values
# because the provider nulls any attribute left unset.
#
# Before first apply: `terraform import supabase_settings.vb_auth jrdosjjgmsoodpjmjqxx`
# (pnpm tf:import -- supabase_settings.vb_auth jrdosjjgmsoodpjmjqxx), then
# `pnpm tf:plan` and confirm the only diff is the auth attribute before
# applying.

variable "supabase_project_ref" {
  description = "Project ref for the shared vb-supabase project"
  type        = string
  default     = "jrdosjjgmsoodpjmjqxx"
}

# Must match the client already configured on the Supabase dashboard's Google
# provider. A variable so it never lands in the repo, though the
# supabase_settings value below still stores it in state. load-vault-tf-env.sh
# exports TF_VAR_supabase_google_client_secret from Vault's
# GOOGLE_AUTH_PROVIDER_CLIENT_SECRET.
variable "supabase_google_client_secret" {
  description = "Google OAuth client secret for the Supabase Google provider"
  type        = string
  sensitive   = true
}

resource "supabase_settings" "vb_auth" {
  project_ref = var.supabase_project_ref

  # Provider's auth attribute is a JSON string of the Management API's auth
  # config object, not a native HCL object.
  auth = jsonencode({
    # Fallback redirect target when redirectTo isn't on the allow list below.
    # A dead domain here silently 404s any such sign-in instead of erroring
    # loudly.
    site_url = "https://hearth.${var.vigilant_broccoli_domain}"

    # One allow-listed entry per app per environment. Comma-separated per the
    # Management API's wire format (not a JSON array).
    uri_allow_list = join(",", [
      "http://localhost:4200/*",                                                # hearth local dev
      "https://staging-hearth.${var.vigilant_broccoli_domain}/auth/callback",   # hearth staging (custom domain)
      "https://staging-hearth.vercel.app/*",                                    # hearth staging
      "https://production-hearth.vercel.app/*",                                 # hearth prod
      "https://hearth.${var.vigilant_broccoli_domain}/*",                       # hearth prod (custom domain)
      "http://localhost:4000/auth/callback",                                    # employee-handler-ui local dev
      "https://demo-employee-handler-ui.vercel.app/*",                          # employee-handler-ui demo (its only deploy)
      "http://localhost:3000/*",                                                # local-manager-next local dev
      "http://127.0.0.1:3000/*",                                                # local-manager-next local dev (127.0.0.1 form)
      "https://manager.vigilant-broccoli.internal/*",                           # local-manager-next prod (PM2)
      "https://staging-balloono.${var.vigilant_broccoli_domain}/auth/callback", # balloono staging (custom domain)
      "https://staging-balloono.vercel.app/*",                                  # balloono staging
      "https://production-balloono.vercel.app/*",                               # balloono prod
      "https://balloono.${var.vigilant_broccoli_domain}/*",                     # balloono prod (custom domain)
      "https://staging-manager.${var.harryliu_dev_domain}/auth/callback",       # mobile manager staging (custom domain)
      "https://staging-vb-manager-next-mobile.vercel.app/auth/callback",        # vb-manager-next mobile staging
      "https://production-vb-manager-next-mobile.vercel.app/auth/callback",     # vb-manager-next mobile prod
      "https://manager.${var.harryliu_dev_domain}/auth/callback",               # vb-manager-next mobile prod (custom domain)
      "https://staging-tasks.${var.vigilant_broccoli_domain}/auth/callback",    # tasks-next staging (custom domain)
      "https://staging-tasks-next.vercel.app/auth/callback",                    # tasks-next staging
      "https://production-tasks-next.vercel.app/auth/callback",                 # tasks-next prod
      "https://tasks.${var.vigilant_broccoli_domain}/auth/callback",            # tasks-next prod (custom domain); exact, since `/*` does not match the two-segment path and the popup's handoff only runs there
    ])

    external_google_enabled          = true
    external_google_client_id        = "88091895337-6a9shp2ld016cncsdr1u0esso80jsr1o.apps.googleusercontent.com"
    external_google_secret           = var.supabase_google_client_secret
    external_google_skip_nonce_check = false
  })

  # The provider nulls out any top-level attribute left unset (it manages the
  # whole project config as one resource), so the remaining blocks mirror the
  # live values captured at import time — matching state exactly so apply
  # never touches them. Change these only when intentionally changing the
  # corresponding dashboard setting.
  api = jsonencode({
    db_extra_search_path = "public, extensions"
    db_schema            = "public,graphql_public"
    max_rows             = 1000
  })

  database = jsonencode({})

  network = jsonencode({
    restrictions = ["0.0.0.0/0", "::/0"]
  })

  storage = jsonencode({
    capabilities = {
      iceberg_catalog = true
      list_v2         = true
    }
    databasePoolMode = ""
    external = {
      upstreamTarget = "canary"
    }
    features = {
      icebergCatalog = {
        enabled       = false
        maxCatalogs   = 2
        maxNamespaces = 10
        maxTables     = 10
      }
      imageTransformation = {
        enabled = false
      }
      s3Protocol = {
        enabled = true
      }
      vectorBuckets = {
        enabled    = false
        maxBuckets = 10
        maxIndexes = 5
      }
    }
    fileSizeLimit = 52428800
  })
}
