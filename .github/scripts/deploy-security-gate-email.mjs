// Sends deploy.yml's security-gate alert email for a high or critical verdict.
// This email is the only place the model's summary, findings and evidence go:
// the repo is public, so the verdict, the pushed range (CHANGE_FILE) and the
// diff facts (META_FILE) are read from files in the security-gate job and
// never pass through step env, job outputs or logs. All of it is commit- or
// LLM-derived, so every value is HTML-escaped. EMAIL_DRY_RUN=true prints the
// message instead of sending it.

import { readFileSync } from 'node:fs';

const EMAIL_URL =
  process.env.EMAIL_URL ?? 'http://127.0.0.1:3000/api/send-email';
const EMAIL_TO = process.env.EMAIL_TO ?? 'harryliu1995@gmail.com';
const EMAIL_FROM =
  process.env.EMAIL_FROM ?? 'Deploy Security Gate <ci-deploy@harryliu.dev>';
const API_KEY_HEADER = 'x-api-key';
const CONTENT_TYPE_HEADER = 'Content-Type';
const JSON_CONTENT_TYPE = 'application/json';
const RECOVERY_COMMAND = 'gh workflow run deploy -f skip_security_gate=true';

const DRY_RUN = process.env.EMAIL_DRY_RUN === 'true';
const RUN_URL = process.env.RUN_URL ?? '';
const SHARED_APP_TOKEN = process.env.SHARED_APP_TOKEN ?? '';
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const VERDICT = readJson(process.env.VERDICT_FILE);
const CHANGE = readJson(process.env.CHANGE_FILE);
const META = readJson(process.env.META_FILE);

const SEVERITY_COLOR = {
  critical: '#82071e',
  high: '#cf222e',
};

const SANS_FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const COLOR = {
  text: '#1f2328',
  muted: '#59636e',
  link: '#0969da',
  surface: '#f6f8fa',
};

const escapeHtml = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const severity = String(VERDICT.severity ?? 'unknown');
const severityColor = SEVERITY_COLOR[severity] ?? COLOR.text;
const findings = Array.isArray(VERDICT.findings) ? VERDICT.findings : [];
const highRisk = Array.isArray(META.high_risk) ? META.high_risk : [];
const shortSha = String(CHANGE.head_sha ?? '').slice(0, 7);
const range = `${String(CHANGE.base ?? '').slice(0, 7)}...${shortSha}`;
// A newline in a commit subject would otherwise inject extra mail headers downstream.
const headSubject = String(CHANGE.head_subject ?? '').replace(/[\r\n]+/g, ' ');
const subject = `Deploy blocked, security review ${severity.toUpperCase()}: ${headSubject} (${shortSha})`;

const paragraph = content => `<p style="margin:0 0 12px 0;">${content}</p>`;
const link = (url, label) =>
  `<a href="${escapeHtml(url)}" style="color:${COLOR.link};">${label}</a>`;

const findingsHtml = findings.length
  ? `<ol style="margin:0 0 12px 0;padding-left:20px;">${findings
      .map(
        finding =>
          `<li style="margin:0 0 8px 0;"><strong>${escapeHtml(finding.file)}</strong> — ${escapeHtml(finding.summary)}` +
          (finding.evidence
            ? `<pre style="margin:4px 0 0 0;padding:8px;background:${COLOR.surface};font-family:${MONO_FONT};font-size:12px;white-space:pre-wrap;">${escapeHtml(finding.evidence)}</pre>`
            : '') +
          `</li>`,
      )
      .join('')}</ol>`
  : '';
const highRiskHtml = highRisk.length
  ? `<p style="margin:0 0 4px 0;">High-risk paths:</p><ul style="margin:0 0 12px 0;">${highRisk
      .map(
        entry =>
          `<li>${escapeHtml(entry.file)} <span style="color:${COLOR.muted};">(${escapeHtml(entry.category)})</span></li>`,
      )
      .join('')}</ul>`
  : '';
const truncatedHtml = META.truncated
  ? paragraph(
      `<strong>The diff was truncated</strong>; ${escapeHtml(META.omitted_total ?? 0)} file(s) were not reviewed.`,
    )
  : '';
const links = [
  CHANGE.pr_url &&
    link(CHANGE.pr_url, `Pull request #${escapeHtml(CHANGE.pr_number)}`),
  link(CHANGE.compare_url, 'View pushed range'),
  link(RUN_URL, 'View run'),
].filter(Boolean);

const html =
  `<div style="font-family:${SANS_FONT};font-size:14px;color:${COLOR.text};padding:16px;">` +
  paragraph(
    `The deploy security gate flagged ${link(CHANGE.commit_url, `<code>${escapeHtml(shortSha)}</code>`)} ${escapeHtml(headSubject)} as <strong style="color:${severityColor};">${escapeHtml(severity)}</strong>. Nothing from this push deployed.`,
  ) +
  paragraph(
    `<span style="color:${COLOR.muted};">Range <code>${escapeHtml(range)}</code> (${escapeHtml(CHANGE.range_mode)}), ${escapeHtml(CHANGE.commit_total)} commit(s)</span>`,
  ) +
  paragraph(escapeHtml(VERDICT.summary)) +
  findingsHtml +
  highRiskHtml +
  truncatedHtml +
  paragraph(
    `Revert the change with a PR, or after review deploy anyway with <code>${escapeHtml(RECOVERY_COMMAND)}</code>.`,
  ) +
  `<p style="margin:0;">${links.join(' · ')}</p>` +
  `</div>`;

const text = [
  `The deploy security gate flagged ${shortSha} ${headSubject} as ${severity}. Nothing from this push deployed.`,
  `Range ${range} (${CHANGE.range_mode ?? ''}), ${CHANGE.commit_total ?? 0} commit(s)`,
  '',
  VERDICT.summary ?? '',
  ...(findings.length
    ? [
        '',
        'Findings:',
        ...findings.map(
          (finding, index) =>
            `${index + 1}. ${finding.file} — ${finding.summary}${finding.evidence ? `\n   ${finding.evidence}` : ''}`,
        ),
      ]
    : []),
  ...(highRisk.length
    ? [
        '',
        'High-risk paths:',
        ...highRisk.map(entry => `- ${entry.file} (${entry.category})`),
      ]
    : []),
  ...(META.truncated ? ['', 'The diff was truncated.'] : []),
  '',
  `Revert the change with a PR, or after review deploy anyway with: ${RECOVERY_COMMAND}`,
  '',
  ...(CHANGE.pr_url ? [CHANGE.pr_url] : []),
  CHANGE.compare_url ?? '',
  RUN_URL,
].join('\n');

const message = { to: EMAIL_TO, from: EMAIL_FROM, subject, html, text };

if (DRY_RUN) {
  console.log(JSON.stringify(message, null, 2));
} else {
  const response = await fetch(EMAIL_URL, {
    method: 'POST',
    headers: {
      [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE,
      [API_KEY_HEADER]: SHARED_APP_TOKEN,
    },
    body: JSON.stringify(message),
  });
  console.log(`deploy-security-gate-email: ${response.status}`);
  // The step is continue-on-error; a failed send surfaces as email-failed in
  // the gate's summary, and the deploy stays blocked either way.
  if (!response.ok) process.exit(1);
}
