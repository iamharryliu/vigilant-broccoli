# Local Dev Sandbox Workflow

How to do attended local coding inside the persistent `vb-agent-sandbox` container.

## Table of Contents

- [Lifecycle](#lifecycle)
- [Commands](#commands)

## Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Running: up (clone repo, install dotfiles)
    Running --> Stopped: down (agent_home volume kept)
    Stopped --> Running: up (git pull --ff-only)
    Running --> Running: refresh-github-token (recreate, volume kept)
    Running --> Running: reset (volume deleted, fresh clone)

    state Running {
        [*] --> Session
        Session: shell or claude/codex tmux session
        Session --> Detached: Ctrl-b d
        Detached --> Session: rerun the same command
    }
```

## Commands

| Command | Effect |
| --- | --- |
| `pnpm agentic:dev-sandbox:up` | Load tokens from Vault into the current shell only (never to disk), then build and start (or recreate) the container, with `git pull --ff-only` on the clone |
| `pnpm agentic:dev-sandbox:shell` | Bash with the dotfiles loaded (`zsh` for the repo aliases) |
| `pnpm agentic:dev-sandbox:claude:auto` | Claude in a persistent `claude-auto` tmux session |
| `pnpm agentic:dev-sandbox:codex:auto` | Codex in a persistent `codex-auto` tmux session |
| `pnpm agentic:dev-sandbox:claude:yolo` | Claude with permission checks bypassed |
| `pnpm agentic:dev-sandbox:codex:yolo` | Codex with approvals and its sandbox disabled |
| `pnpm agentic:dev-sandbox:logs` | Follow provisioning logs |
| `pnpm agentic:dev-sandbox:down` | Stop the container; the `agent_home` volume (clone, tmux, CLI logins) survives |
| `pnpm agentic:dev-sandbox:reset` | Delete the volume and rebuild from scratch, losing unpushed work |

- Start Docker Desktop before `up`. Export `SANDBOX_VAULT_ENV_VARS=NAME1,NAME2` first to inject extra Vault keys.
- Work in `/home/agent/vigilant-broccoli`, the container's own clone, not your Mac checkout. Branch, edit, commit and push there; your uncommitted Mac edits are not visible inside.
- Run `mise install` once for the pinned toolchain, then the usual `pnpm install` and `pnpm nx` targets.
- Detach tmux (`Ctrl-b d`) and the session keeps running; the same command reattaches.
- Push anything you want to keep before a `reset`.
