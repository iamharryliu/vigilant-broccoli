#!/usr/bin/env node
// Patches high and critical npm advisories with in-range lockfile bumps, per
// target: audit, `pnpm update --depth Infinity <alerted names>` (or
// `npm audit fix --package-lock-only`), re-audit, report what was fixed and
// what remains.
//
//   node scripts/node/dependency-audit-fix.mjs [--report <file>]
//
// Names are passed without versions on purpose: a version or range that only a
// release younger than pnpm's one-day minimumReleaseAge satisfies is appended
// to `minimumReleaseAgeExclude` (projects/nx-workspace/CONTEXT.md). A target
// whose update fixes no advisory is restored, so peer-resolution churn alone
// never opens a PR. Fails when a pnpm-workspace.yaml, an `overrides` block or
// a dependency's major changes, or when the bump introduces pin drift.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  PNPM,
  PNPM_LOCKFILE,
  WORKSPACE_FILE,
  abs,
  guardViolations,
  isAlignClean,
  pnpmLockVersions,
  reportPathArg,
  restore,
  runJson,
  snapshot,
  table,
  walkPackageJsons,
} from './dependency-update-guards.mjs';

const NPM = 'npm';
const TARGETS = [
  { dir: '.', manager: PNPM },
  { dir: 'infrastructure/code-server/web-terminal', manager: NPM },
  { dir: 'projects/leetcode/typescript', manager: PNPM },
  { dir: 'projects/nx-workspace', manager: PNPM },
];
const SEVERITIES = new Set(['high', 'critical']);
const LOCKFILE = { [PNPM]: PNPM_LOCKFILE, [NPM]: 'package-lock.json' };

const reportPath = reportPathArg(process.argv.slice(2));

const isWorkspace = target => existsSync(abs(join(target.dir, WORKSPACE_FILE)));

// A non-workspace target owns only its own package.json; walking the repo root
// would otherwise claim every nested project.
const trackedFiles = target => [
  abs(join(target.dir, LOCKFILE[target.manager])),
  abs(join(target.dir, WORKSPACE_FILE)),
  ...(isWorkspace(target)
    ? walkPackageJsons(abs(target.dir))
    : [abs(join(target.dir, 'package.json'))]),
];

const advisoryId = ({ github_advisory_id, url, id }) =>
  github_advisory_id ?? url?.match(/GHSA-[\w-]+/)?.[0] ?? String(id);

const pnpmAdvisories = dir => {
  const json = runJson(PNPM, ['audit', '--json'], dir);
  if (json.error)
    throw new Error(`pnpm audit failed: ${JSON.stringify(json.error)}`);
  return Object.values(json.advisories ?? {})
    .filter(advisory => SEVERITIES.has(advisory?.severity))
    .map(advisory => ({
      module: advisory.module_name,
      id: advisoryId(advisory),
      url: advisory.url ?? '',
      severity: advisory.severity,
      patched: advisory.patched_versions ?? '',
      versions: [
        ...new Set(
          (advisory.findings ?? []).map(f => f.version).filter(Boolean),
        ),
      ],
      path: advisory.findings?.find(f => f.paths?.length)?.paths[0] ?? '',
    }));
};

const npmLockVersions = dir => {
  const lock = JSON.parse(readFileSync(join(dir, LOCKFILE[NPM]), 'utf8'));
  return Object.entries(lock.packages ?? {}).filter(([path]) => path);
};

const npmAdvisories = dir => {
  const json = runJson(NPM, ['audit', '--json'], dir);
  if (json.error)
    throw new Error(`npm audit failed: ${JSON.stringify(json.error)}`);
  const lockPackages = npmLockVersions(dir);
  // `via` holds advisory objects for the vulnerable package itself and plain
  // names for parents that are only vulnerable through it.
  return Object.values(json.vulnerabilities ?? {}).flatMap(vulnerability =>
    (vulnerability?.via ?? [])
      .filter(via => typeof via === 'object' && SEVERITIES.has(via.severity))
      .map(via => {
        const module = via.dependency ?? via.name ?? vulnerability.name;
        const nodes = vulnerability.nodes ?? [];
        return {
          module,
          id: advisoryId(via),
          url: via.url ?? '',
          severity: via.severity,
          patched: via.range ? `outside ${via.range}` : '',
          versions: [
            ...new Set(
              lockPackages
                .filter(([path]) => nodes.includes(path))
                .map(([, entry]) => entry.version),
            ),
          ],
          path: (nodes[0] ?? '')
            .replace(/^node_modules\//, '')
            .split('/node_modules/')
            .join('>'),
        };
      }),
  );
};

const lockedVersions = (target, module) => {
  const dir = abs(target.dir);
  const entries =
    target.manager === PNPM
      ? pnpmLockVersions(dir)
      : npmLockVersions(dir).map(([path, entry]) => [
          path.split('node_modules/').at(-1),
          entry.version,
        ]);
  return new Set(entries.filter(([name]) => name === module).map(([, v]) => v));
};

const updateTarget = (target, modules) => {
  const dir = abs(target.dir);
  if (target.manager === NPM) {
    // npm exits non-zero when anything remains unfixable; the re-audit reports it.
    spawnSync(
      NPM,
      ['audit', 'fix', '--package-lock-only', '--ignore-scripts'],
      {
        cwd: dir,
        stdio: 'inherit',
      },
    );
    return;
  }
  // --lockfile-only runs no lifecycle scripts (the root postinstall would
  // install the whole nx-workspace). -r only inside a workspace: outside one it
  // walks every nested project.
  execFileSync(
    PNPM,
    [
      'update',
      ...(isWorkspace(target) ? ['-r'] : []),
      '--depth',
      'Infinity',
      '--lockfile-only',
      ...modules,
    ],
    { cwd: dir, stdio: 'inherit' },
  );
};

const key = ({ module, id }) => `${module}\0${id}`;

// pnpm can list one GHSA under several npm advisory ids.
const auditTarget = target => [
  ...new Map(
    (target.manager === PNPM ? pnpmAdvisories : npmAdvisories)(
      abs(target.dir),
    ).map(advisory => [key(advisory), advisory]),
  ).values(),
];

const link = ({ id, url }) => (url ? `[${id}](${url})` : id);

const initialAlignClean = isAlignClean();
const initialFiles = snapshot(TARGETS.flatMap(trackedFiles));
const fixed = [];
const remaining = [];
const counts = [];

// Returns the advisories left after the update, restoring the target's files
// when nothing was fixed.
const fixTarget = (target, before) => {
  const files = snapshot(trackedFiles(target));
  const modules = [...new Set(before.map(({ module }) => module))].sort();
  const versionsBefore = new Map(
    modules.map(module => [module, lockedVersions(target, module)]),
  );
  updateTarget(target, modules);
  const after = auditTarget(target);
  const afterKeys = new Set(after.map(key));
  const targetFixed = before.filter(advisory => !afterKeys.has(key(advisory)));
  if (!targetFixed.length) {
    restore(files);
    return before;
  }
  for (const advisory of targetFixed) {
    const added = [...lockedVersions(target, advisory.module)].filter(
      version => !versionsBefore.get(advisory.module).has(version),
    );
    fixed.push({
      target: target.dir,
      ...advisory,
      to: added.length ? added.join(', ') : 'removed',
    });
  }
  return after;
};

for (const target of TARGETS) {
  console.log(`\n== ${target.dir} (${target.manager})`);
  const before = auditTarget(target);
  const after = before.length ? fixTarget(target, before) : before;
  remaining.push(
    ...after.map(advisory => ({ target: target.dir, ...advisory })),
  );
  counts.push(`${target.dir}: ${before.length} → ${after.length}`);
  console.log(`high/critical advisories: ${before.length} → ${after.length}`);
}

const violations = guardViolations(initialFiles, initialAlignClean);

const byTarget = (a, b) =>
  a.target.localeCompare(b.target) ||
  a.module.localeCompare(b.module) ||
  a.id.localeCompare(b.id);

const report = [
  `High/critical advisories per target (before → after): ${counts.join('; ')}.`,
  '',
  `### Fixed (${fixed.length})`,
  '',
  ...(fixed.length
    ? table(
        ['Target', 'Package', 'From → to', 'Advisory'],
        fixed
          .sort(byTarget)
          .map(f => [
            f.target,
            f.module,
            `${f.versions.join(', ')} → ${f.to}`,
            link(f),
          ]),
      )
    : ['None.']),
  '',
  `### Remaining (${remaining.length})`,
  '',
  ...(remaining.length
    ? [
        'These need a major bump, an upstream release, or a parent package that pins the vulnerable version exactly.',
        '',
        ...table(
          [
            'Target',
            'Package',
            'Locked version',
            'Advisory',
            'Patched version',
            'Example path',
          ],
          remaining
            .sort(byTarget)
            .map(r => [
              r.target,
              r.module,
              r.versions.join(', '),
              `${link(r)} (${r.severity})`,
              r.patched,
              r.path ? `\`${r.path.replaceAll('>', ' > ')}\`` : '',
            ]),
        ),
      ]
    : ['None.']),
].join('\n');

if (reportPath) writeFileSync(reportPath, `${report}\n`);
console.log(`\n${report}`);

if (violations.length) {
  console.error(
    `\nAUDIT_FIX_GUARD_FAILED:\n${violations.map(v => `- ${v}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(
  fixed.length
    ? `\nAUDIT_FIX_CHANGED: ${fixed.length} fixed.`
    : '\nAUDIT_FIX_CLEAN: nothing fixable in range.',
);
