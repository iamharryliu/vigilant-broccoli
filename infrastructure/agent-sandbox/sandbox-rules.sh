#!/bin/bash
# Sourced, never run. Prompt rules shared by every runner's "Sandbox execution
# rules:" block, so agents learn the sandbox's limits up front instead of by
# failing. Keep in sync with init-firewall.sh's ALLOWED_DOMAINS.

# shellcheck disable=SC2034 # read by the runners that source this file
SANDBOX_NETWORK_RULE="- Terraform providers are unreachable (registry.terraform.io is not in init-firewall.sh's allowlist), and so are Vault, live VMs and Cloudflare Access: do not run \`terraform init\`, \`terraform validate\` or \`terraform plan\`; run \`terraform fmt\` only and rely on ci-pr-check's terraform-validate job for validation, without listing the skipped validation as a PR concern."
