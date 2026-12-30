FROM node:24-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git gnupg openssh-client iproute2 procps less \
    iptables ipset dnsutils \
    zsh tmux vim neovim fzf ripgrep jq lsof zip unzip \
    python3 python3-pip python3-venv \
    wamerican \
    && rm -rf /var/lib/apt/lists/* \
    && pip3 install --no-cache-dir --break-system-packages pre-commit codespell==2.4.1

RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /usr/share/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
    && apt-get update && apt-get install -y --no-install-recommends gh \
    && rm -rf /var/lib/apt/lists/*

# Exact pins, never ranges: these CLIs run with GitHub and model credentials, so
# a rebuild must not pull a release published (or hijacked) since the last bump.
# Claude Code needs 2.1.277 or later to read the AGENTS.md context adapters.
RUN npm install -g @anthropic-ai/claude-code@2.1.340 @openai/codex@0.174.0 pnpm@11.9.0

# mise.run resolves the pinned release from github.com; build time is outside the egress firewall.
ARG MISE_VERSION=v2026.10.10
RUN curl -fsSL https://mise.run | MISE_VERSION="$MISE_VERSION" MISE_INSTALL_PATH=/usr/local/bin/mise sh

# bash stays the login shell: the runners exec bash scripts, and the entrypoint wires both rc files.
RUN useradd -m -s /bin/bash agent

# The resume-pdf-fit pre-commit hook renders the resume with Playwright's headless Chromium. Browsers
# download at build time (outside the egress firewall) into the agent's cache; keep the version on
# the workspace lockfile's playwright, since each release expects its own browser revision.
ARG PLAYWRIGHT_VERSION=1.61.1
RUN npm exec --yes --package="playwright@$PLAYWRIGHT_VERSION" -- playwright install-deps chromium \
    && HOME=/home/agent runuser -u agent -- npm exec --yes --package="playwright@$PLAYWRIGHT_VERSION" -- playwright install --only-shell chromium \
    && npm cache clean --force \
    && rm -rf /var/lib/apt/lists/*

COPY init-firewall.sh entrypoint.sh solve-todo-runner.sh publish-pr.sh pr-screenshots.py commit-subject.sh no-changes.sh sandbox-rules.sh /usr/local/bin/
RUN chmod 755 /usr/local/bin/init-firewall.sh /usr/local/bin/entrypoint.sh /usr/local/bin/solve-todo-runner.sh /usr/local/bin/publish-pr.sh /usr/local/bin/pr-screenshots.py /usr/local/bin/commit-subject.sh /usr/local/bin/no-changes.sh /usr/local/bin/sandbox-rules.sh

WORKDIR /home/agent
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["sleep", "infinity"]
