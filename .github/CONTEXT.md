# Agent Context — .github

Read [workflow-conventions.md](../docs/ci/workflow-conventions.md) before workflow changes.

## Table of Contents

- [Nuances](#nuances)
  - [deploy's security-gate must stay push-only and never execute the change](#deploys-security-gate-must-stay-push-only-and-never-execute-the-change)

## Nuances

### deploy's security-gate must stay push-only and never execute the change

`deploy.yml`'s `security-gate` job reads `kv/data/secrets` through the main-bound `github-actions-role`, which is safe because it runs only on `push` to `main`: the YAML is `main`'s own, with OIDC `ref` `refs/heads/main`. Never extend it to `pull_request` or `pull_request_target`, which would run a PR's own edited reviewer or put PR code next to `CLAUDE_CODE_OAUTH_TOKEN`. Keep the diff as API data (`gh api` compare, pinned to the pushed SHA), the checkout of the pushed commit with `persist-credentials: false` and never executed, and Claude in the `env -i` allowlist and file-tool confinement (`--restricted`, `blockReadsOutsideWorkingDirectories`, absolute `Read` denies) in `.github/scripts/deploy-security-gate.sh`. The repo is public and step `env:` values print in the log, so the model's text must stay in the job's `verdict.json` and reach only the email: never put it in a summary, annotation, echo, job output or step `env:`. Every step but `Block deploy on a high or critical verdict` is `continue-on-error`, so only a `high`/`critical` verdict can fail the job; jobs needing it use `!cancelled() && needs.security-gate.result != 'failure'` because it is skipped on dispatch and `workflow_call`. The review base is the last commit a `deploy` run cleared, found through the Actions API (`actions: read` on the job) from the `Mark commit reviewed` step, which runs only for a `passed` result; renaming that step without `GATE_MARK_STEP` in the script silently reverts every review to `github.event.before`. Re-verify the confinement with a real `claude -p` before bumping the pinned Claude Code version. [Credentials](../docs/infrastructure/secret-management.md#deploy-security-gate-credentials).
