// `check` lists the account's Cloudflare tunnels and Access service tokens,
// writes both tables to the job summary and REPORT_MD_PATH, the structured
// result to REPORT_JSON_PATH and the level to GITHUB_OUTPUT; `todo` keeps the
// one TODO.md row with TODO_ROW_ID in step with that result, writes the bot
// PR's body to PR_BODY_PATH and `{ action, title }` to TODO_RESULT_PATH;
// `email` sends the problem list through the email service tunnel opened by
// the workflow.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const API_BASE = 'https://api.cloudflare.com/client/v4';
const PER_PAGE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_URL =
  process.env.EMAIL_URL ?? 'http://127.0.0.1:3000/api/send-email';
const EMAIL_TO = process.env.EMAIL_TO ?? 'harryliu1995@gmail.com';
const EMAIL_FROM =
  process.env.EMAIL_FROM ?? 'Tunnel Monitor <ci-deploy@harryliu.dev>';
const REPORT_JSON_PATH = process.env.REPORT_JSON_PATH ?? '';
const REPORT_MD_PATH = process.env.REPORT_MD_PATH ?? '';
const PR_BODY_PATH = process.env.PR_BODY_PATH ?? '';
const TODO_PATH = process.env.TODO_PATH ?? 'TODO.md';
const TODO_RESULT_PATH = process.env.TODO_RESULT_PATH ?? '';
const RUN_URL = process.env.RUN_URL ?? '';

const LEVEL = { ok: 'ok', warning: 'warning', failure: 'failure' };
const HEALTHY = 'healthy';
const WARNING_TUNNEL_STATUSES = ['degraded'];
const DEFAULT_TOKEN_WARNING_DAYS = 30;
const TOKEN_WARNING_DAYS =
  Number(process.env.TOKEN_WARNING_DAYS) || DEFAULT_TOKEN_WARNING_DAYS;
const TOKEN_FAILURE_DAYS = 7;
const KIND = { tunnel: 'tunnel', token: 'token' };

// Fixed in the workflow's env, so every run finds and rewrites the same row and
// a re-raised problem reuses it instead of minting a new one.
const TODO_ROW_ID = process.env.TODO_ROW_ID ?? '';
const TODO_TYPE = 'Maintenance';
const TODO_PRIORITY = { [LEVEL.warning]: 'P2', [LEVEL.failure]: 'P1' };
const TODO_AGENT = 'assisted';
const TODO_EFFORT = 'S';
const TODO_MODEL = 'sonnet';
// Mirrors the Type order in docs/todo-pattern.md, which keeps rows grouped by
// Type and then by priority.
const TYPE_ORDER = [
  'QA',
  'Security',
  'Performance',
  TODO_TYPE,
  'Chore',
  'Refactor',
  'Feature Enhancements',
  'UI Cleanup',
  'Not so serious',
];
const PRIORITY_ORDER = ['P1', 'P2', 'P3', 'NA'];
const TYPE_CELL_INDEX = 1;
const PRIORITY_CELL_INDEX = 2;
const TODO_ROW_RE = /^\|\s*[0-9a-f]{6}\s*\|/;
const UNESCAPED_PIPE_RE = /(?<!\\)\|/g;
const TODO_ACTION = {
  added: 'added',
  updated: 'updated',
  removed: 'removed',
  none: 'none',
};
const TITLE_PREFIX = 'chore(infrastructure):';
const WORKFLOW_PATH = '.github/workflows/cron-check-cloudflare-tunnels.yml';
const TF_ENV_COMMAND =
  'eval "$(./infrastructure/terraform/scripts/load-vault-tf-env.sh)"';
const TUNNEL_NUANCE =
  '`infrastructure/terraform/CONTEXT.md` nuance "A tunnel-only SSH VM is unreachable when its cloudflared is down"';

const setOutputs = outputs =>
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    Object.entries(outputs)
      .map(([key, value]) => `${key}<<EOF\n${value}\nEOF\n`)
      .join(''),
  );

const listAll = async path => {
  const results = [];
  for (let page = 1; ; page++) {
    const separator = path.includes('?') ? '&' : '?';
    const response = await fetch(
      `${API_BASE}${path}${separator}per_page=${PER_PAGE}&page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        },
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.success) {
      throw new Error(
        `Cloudflare ${path} failed: ${response.status} ${JSON.stringify(body.errors ?? [])}`,
      );
    }
    results.push(...body.result);
    const totalPages = body.result_info?.total_pages ?? 1;
    if (page >= totalPages || body.result.length === 0) return results;
  }
};

const classifyTunnel = tunnel =>
  tunnel.status === HEALTHY
    ? LEVEL.ok
    : WARNING_TUNNEL_STATUSES.includes(tunnel.status)
      ? LEVEL.warning
      : LEVEL.failure;

const classifyToken = daysLeft =>
  daysLeft === null
    ? LEVEL.ok
    : daysLeft < TOKEN_FAILURE_DAYS
      ? LEVEL.failure
      : daysLeft < TOKEN_WARNING_DAYS
        ? LEVEL.warning
        : LEVEL.ok;

const worst = levels =>
  levels.includes(LEVEL.failure)
    ? LEVEL.failure
    : levels.includes(LEVEL.warning)
      ? LEVEL.warning
      : LEVEL.ok;

const expiryDate = expiresAt => expiresAt.slice(0, 10);

const renderTables = ({ tunnelRows, tokenRows, level }) =>
  [
    '## Cloudflare tunnels',
    '',
    '| Tunnel | Status | Level |',
    '| --- | --- | --- |',
    ...tunnelRows.map(row => `| ${row.name} | ${row.status} | ${row.level} |`),
    '',
    '## Access service tokens',
    '',
    `Warn within ${TOKEN_WARNING_DAYS} days of expiry, fail within ${TOKEN_FAILURE_DAYS}.`,
    '',
    '| Token | Expires (UTC) | Days left | Level |',
    '| --- | --- | --- | --- |',
    ...tokenRows.map(
      row =>
        `| ${row.name} | ${row.expiresAt} | ${row.daysLeft ?? 'n/a'} | ${row.level} |`,
    ),
    '',
    `**Overall: ${level}**`,
    '',
  ].join('\n');

const check = async () => {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const [tunnels, tokens] = await Promise.all([
    listAll(`/accounts/${accountId}/cfd_tunnel?is_deleted=false`),
    listAll(`/accounts/${accountId}/access/service_tokens`),
  ]);

  const tunnelRows = tunnels
    .map(tunnel => ({
      name: tunnel.name,
      status: tunnel.status,
      level: classifyTunnel(tunnel),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const now = Date.now();
  const tokenRows = tokens
    .map(token => {
      const expiresMs = token.expires_at ? Date.parse(token.expires_at) : null;
      const daysLeft =
        expiresMs === null ? null : Math.floor((expiresMs - now) / DAY_MS);
      return {
        name: token.name,
        expiresAt: token.expires_at ?? 'never',
        daysLeft,
        level: classifyToken(daysLeft),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const problems = [
    ...tunnelRows
      .filter(row => row.level !== LEVEL.ok)
      .map(row => ({
        kind: KIND.tunnel,
        name: row.name,
        status: row.status,
        key: `tunnel:${row.name}:${row.status}`,
        level: row.level,
        text: `Tunnel ${row.name} is ${row.status}`,
      })),
    ...tokenRows
      .filter(row => row.level !== LEVEL.ok)
      .map(row => ({
        kind: KIND.token,
        name: row.name,
        expiresAt: row.expiresAt,
        expired: row.daysLeft < 0,
        key: `token:${row.name}:${row.expiresAt}:${row.level}`,
        level: row.level,
        text:
          row.daysLeft < 0
            ? `Access service token ${row.name} expired ${row.expiresAt}`
            : `Access service token ${row.name} expires ${row.expiresAt} (${row.daysLeft} days)`,
      })),
  ];
  const level = worst(problems.map(problem => problem.level));
  const report = { level, tunnelRows, tokenRows, problems };

  const tables = renderTables(report);
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, tables);
  if (REPORT_MD_PATH) writeFileSync(REPORT_MD_PATH, tables);
  if (REPORT_JSON_PATH) writeFileSync(REPORT_JSON_PATH, JSON.stringify(report));

  // The alert key ignores the days-left count so an unchanged problem set
  // emails once instead of every day.
  const alertKey = createHash('sha256')
    .update(
      problems
        .map(problem => problem.key)
        .sort()
        .join('\n'),
    )
    .digest('hex')
    .slice(0, 16);
  setOutputs({
    level,
    alert_key: alertKey,
    problems: problems
      .map(problem => `${problem.level}: ${problem.text}`)
      .join('\n'),
  });
  problems.forEach(problem =>
    console.log(
      `::${problem.level === LEVEL.failure ? 'error' : 'warning'}::${problem.text}`,
    ),
  );
};

// Terraform resource names follow the token name with `_` for `-`
// (`gitea-ssh-ci` is `gitea_ssh_ci`).
const tokenAddress = name =>
  `cloudflare_zero_trust_access_service_token.${name.replace(/-/g, '_')}`;

const problemLine = problem =>
  problem.kind === KIND.tunnel
    ? `Tunnel \`${problem.name}\` is \`${problem.status}\` (${problem.level})`
    : problem.expired
      ? `Access service token \`${problem.name}\` expired on ${expiryDate(problem.expiresAt)} (${problem.level})`
      : `Access service token \`${problem.name}\` expires on ${expiryDate(problem.expiresAt)} (${problem.level})`;

const fixLine = problem =>
  problem.kind === KIND.tunnel
    ? `Tunnel \`${problem.name}\`: on its VM, check the \`cloudflared\` container (\`docker ps -a --filter name=cloudflared\`, \`docker logs cloudflared\`) and restart it; if SSH is already gone, recover through the ${TUNNEL_NUANCE}.`
    : `Token \`${problem.name}\`: \`${TF_ENV_COMMAND} && terraform -chdir=infrastructure/terraform apply -replace=${tokenAddress(problem.name)}\` (it has \`create_before_destroy\`, so the Access policy moves to the new token before the old one is deleted), then \`pnpm tf:post-apply\` to sync the new credentials.`;

const todoCells = ({ level, problems }) => {
  const brief = `A Cloudflare tunnel is unhealthy or an Access service token is close to expiring, so SSH to a VM or CI's service-token probes will break. Restart the tunnel's cloudflared container or renew the token with a Terraform replace, then sync it to Vault.`;
  const description = [
    `\`cron-check-cloudflare-tunnels\` (\`${WORKFLOW_PATH}\`, \`.github/scripts/cloudflare-tunnels-check.mjs\`) found:`,
    ...problems.map(problem => `- ${problemLine(problem)}`),
  ].join('<br>');
  const fix = [
    ...problems.map((problem, idx) => `${idx + 1}. ${fixLine(problem)}`),
    `${problems.length + 1}. Dispatch \`gh workflow run cron-check-cloudflare-tunnels --ref main\`; once every tunnel is healthy and no token is within ${DEFAULT_TOKEN_WARNING_DAYS} days of expiry, it removes this row.`,
  ].join('<br>');
  return [
    TODO_ROW_ID,
    TODO_TYPE,
    TODO_PRIORITY[level],
    TODO_AGENT,
    TODO_EFFORT,
    TODO_MODEL,
    brief,
    description,
    fix,
  ].map(cell => cell.replace(/\\/g, '\\\\').replace(/\|/g, '\\|'));
};

const splitCells = line =>
  line
    .trim()
    .slice(1, -1)
    .split(UNESCAPED_PIPE_RE)
    .map(cell => cell.trim());
const renderRow = cells => `| ${cells.join(' | ')} |`;

const rank = (order, value) => {
  const idx = order.indexOf(value);
  return idx === -1 ? order.length : idx;
};

// After the last row whose Type sorts before ours, or whose Type matches and
// priority is at least as high.
const insertIndex = (lines, priority) => {
  const tableStart = lines.findIndex(line => line.startsWith('|'));
  if (tableStart === -1) throw new Error('TODO.md has no table.');
  const typeRank = rank(TYPE_ORDER, TODO_TYPE);
  const priorityRank = rank(PRIORITY_ORDER, priority);
  // Header and separator rows come first, so the default slot is after them.
  let insertAt = tableStart + 2;
  lines.forEach((line, idx) => {
    if (!TODO_ROW_RE.test(line)) return;
    const cells = splitCells(line);
    const rowTypeRank = rank(TYPE_ORDER, cells[TYPE_CELL_INDEX]);
    if (
      rowTypeRank < typeRank ||
      (rowTypeRank === typeRank &&
        rank(PRIORITY_ORDER, cells[PRIORITY_CELL_INDEX]) <= priorityRank)
    ) {
      insertAt = idx + 1;
    }
  });
  return insertAt;
};

const prTitle = ({ level, problems }) => {
  if (level === LEVEL.ok) {
    return `${TITLE_PREFIX} Remove the Cloudflare tunnel health TODO now that every tunnel and Access service token is healthy.`;
  }
  if (problems.length > 1) {
    return `${TITLE_PREFIX} Fix ${problems.length} Cloudflare tunnel and Access service token problems before SSH and CI break.`;
  }
  const [problem] = problems;
  if (problem.kind === KIND.tunnel) {
    return `${TITLE_PREFIX} Restore the ${problem.name} Cloudflare tunnel, which is ${problem.status}.`;
  }
  return problem.expired
    ? `${TITLE_PREFIX} Renew the ${problem.name} Access service token, which expired on ${expiryDate(problem.expiresAt)}.`
    : `${TITLE_PREFIX} Renew the ${problem.name} Access service token before it expires on ${expiryDate(problem.expiresAt)}.`;
};

const prBody = (report, action) => {
  const tables = readFileSync(REPORT_MD_PATH, 'utf8');
  const fixes =
    report.level === LEVEL.ok
      ? ['Nothing to fix: merging removes the row.']
      : report.problems.map(
          (problem, idx) => `${idx + 1}. ${fixLine(problem)}`,
        );
  return [
    '## Summary',
    '',
    `Daily \`cron-check-cloudflare-tunnels\` [run](${RUN_URL}) ${action === TODO_ACTION.none ? 'left' : action} TODO.md row \`${TODO_ROW_ID}\` (Type \`${TODO_TYPE}\`${report.level === LEVEL.ok ? '' : `, Priority \`${TODO_PRIORITY[report.level]}\``}). Each run rewrites this PR's title and body, and a run that finds nothing wrong closes it or turns it into the row's removal.`,
    '',
    tables,
    '## Fix',
    '',
    ...fixes,
    '',
  ].join('\n');
};

const todo = () => {
  const report = JSON.parse(readFileSync(REPORT_JSON_PATH, 'utf8'));
  const lines = readFileSync(TODO_PATH, 'utf8').split('\n');
  const existingIdx = lines.findIndex(line =>
    new RegExp(`^\\|\\s*${TODO_ROW_ID}\\s*\\|`).test(line),
  );
  const existing = existingIdx === -1 ? null : lines[existingIdx];
  if (existingIdx !== -1) lines.splice(existingIdx, 1);

  let action = TODO_ACTION.none;
  if (report.level === LEVEL.ok) {
    if (existing) action = TODO_ACTION.removed;
  } else {
    const row = renderRow(todoCells(report));
    const priority = TODO_PRIORITY[report.level];
    lines.splice(insertIndex(lines, priority), 0, row);
    if (!existing) action = TODO_ACTION.added;
    else if (existing !== row || existingIdx !== lines.indexOf(row))
      action = TODO_ACTION.updated;
  }

  if (action !== TODO_ACTION.none) writeFileSync(TODO_PATH, lines.join('\n'));
  if (PR_BODY_PATH) writeFileSync(PR_BODY_PATH, prBody(report, action));
  console.log(`cloudflare-tunnels-check todo: ${action} (${report.level}).`);
  writeFileSync(
    TODO_RESULT_PATH,
    JSON.stringify({ action, title: prTitle(report) }),
  );
};

const email = async () => {
  const { LEVEL: level, PROBLEMS, SHARED_APP_TOKEN } = process.env;
  const heading =
    level === LEVEL.failure
      ? 'Cloudflare tunnel or Access token failure'
      : level === LEVEL.warning
        ? 'Cloudflare tunnel or Access token warning'
        : 'Cloudflare tunnel and Access token report';
  const lines = PROBLEMS.split('\n').filter(Boolean);
  const html =
    `<div style="font-family:sans-serif;font-size:14px;padding:16px;"><p><strong>${heading}</strong></p><ul>` +
    lines.map(line => `<li>${line}</li>`).join('') +
    `</ul><p><a href="${RUN_URL}">View run</a></p></div>`;
  const text = [heading, ...lines, '', RUN_URL].join('\n');
  const response = await fetch(EMAIL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': SHARED_APP_TOKEN,
    },
    body: JSON.stringify({
      to: EMAIL_TO,
      from: EMAIL_FROM,
      subject: `${heading}: ${lines.length} problem${lines.length === 1 ? '' : 's'}`,
      html,
      text,
    }),
  });
  console.log(`cloudflare-tunnels-check email: ${response.status}`);
  if (!response.ok) process.exit(1);
};

const COMMANDS = { check, todo, email };
await COMMANDS[process.argv[2]]();
