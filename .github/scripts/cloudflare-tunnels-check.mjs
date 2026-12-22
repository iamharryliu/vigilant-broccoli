// `check` lists the account's Cloudflare tunnels and Access service tokens,
// writes both tables to the job summary and the result to GITHUB_OUTPUT;
// `email` sends the problem list through the email service tunnel opened by
// the workflow.
import { appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const API_BASE = 'https://api.cloudflare.com/client/v4';
const PER_PAGE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_URL =
  process.env.EMAIL_URL ?? 'http://127.0.0.1:3000/api/send-email';
const EMAIL_TO = process.env.EMAIL_TO ?? 'harryliu1995@gmail.com';
const EMAIL_FROM =
  process.env.EMAIL_FROM ?? 'Tunnel Monitor <ci-deploy@harryliu.dev>';

const LEVEL = { ok: 'ok', warning: 'warning', failure: 'failure' };
const HEALTHY = 'healthy';
const WARNING_TUNNEL_STATUSES = ['degraded'];
const TOKEN_WARNING_DAYS = 30;
const TOKEN_FAILURE_DAYS = 7;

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
        key: `tunnel:${row.name}:${row.status}`,
        level: row.level,
        text: `Tunnel ${row.name} is ${row.status}`,
      })),
    ...tokenRows
      .filter(row => row.level !== LEVEL.ok)
      .map(row => ({
        key: `token:${row.name}:${row.expiresAt}:${row.level}`,
        level: row.level,
        text:
          row.daysLeft < 0
            ? `Access service token ${row.name} expired ${row.expiresAt}`
            : `Access service token ${row.name} expires ${row.expiresAt} (${row.daysLeft} days)`,
      })),
  ];
  const level = worst(problems.map(problem => problem.level));

  const summary = [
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
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);

  // The alert key ignores the days-left count so an unchanged problem set
  // alerts once instead of every day.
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

const email = async () => {
  const { LEVEL: level, PROBLEMS, RUN_URL, SHARED_APP_TOKEN } = process.env;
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

const COMMANDS = { check, email };
await COMMANDS[process.argv[2]]();
