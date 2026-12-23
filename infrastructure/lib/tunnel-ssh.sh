#!/bin/bash
#
# SSH to a VM whose port 22 is closed and whose sshd is reached through its
# Cloudflare tunnel behind Access (`ssh://` ingress, e.g. rabbitmq-vm at
# `terraform output -raw oci_vm_ssh_host`), for scripts that call ssh directly
# with a word-split "$SSH_OPTS" string instead of scripts/shell/oci-ssh.sh. The
# ProxyCommand contains spaces, so it cannot ride in that string; tunnel_ssh
# adds it as one argument.
#
# Interactive runs authenticate with a browser Access login (tunnel_ssh_login,
# cached for the app's 24h session). CI exports TUNNEL_SERVICE_TOKEN_ID /
# TUNNEL_SERVICE_TOKEN_SECRET, which `cloudflared access ssh` reads from the
# environment, so the token never lands in argv.

TUNNEL_SSH_PROXY_COMMAND='cloudflared access ssh --hostname %h'

tunnel_ssh_require_cloudflared() {
  command -v cloudflared >/dev/null || {
    echo "cloudflared not found; run \`mise install\` from the repo root." >&2
    return 1
  }
}

# tunnel_ssh_login HOST — fetch the Access token up front so the first ssh
# below is not cut off by ConnectTimeout while the browser login is pending.
tunnel_ssh_login() {
  local host="$1"
  tunnel_ssh_require_cloudflared || return 1
  [ -z "${TUNNEL_SERVICE_TOKEN_ID:-}" ] || return 0
  echo "Cloudflare Access login for ${host} (opens a browser unless a session is cached)..."
  # `access login` prints the JWT on stdout.
  cloudflared access login "https://${host}" >/dev/null
}

# tunnel_ssh [SSH_ARGS]...
tunnel_ssh() {
  ssh -o "ProxyCommand=${TUNNEL_SSH_PROXY_COMMAND}" "$@"
}

# tunnel_ssh_secrets "SSH_OPTS" TARGET SCRIPT [NAME VALUE]... — ssh_secrets
# through the tunnel; needs ssh-secrets.sh sourced.
tunnel_ssh_secrets() {
  local ssh_opts="$1" target="$2" script="$3"
  shift 3
  local prelude
  prelude="$(_secrets_prelude "$@")"
  _secrets_payload "$@" | tunnel_ssh $ssh_opts "$target" "$prelude
$script"
}
