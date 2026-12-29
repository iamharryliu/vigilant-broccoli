#!/usr/bin/env node
// Applies every in-range minor and patch update in the nx-workspace in one
// `pnpm update -r --lockfile-only '!nx' '!@nx/*'`, then reports the bumped
// direct dependencies and the majors left for a manual migration.
//
//   node scripts/node/dependency-update-minor.mjs [--report <file>]
//
// No names, versions or ranges are passed, so pnpm stays inside each existing
// semver range and only picks releases older than the one-day
// minimumReleaseAge (projects/nx-workspace/CONTEXT.md). nx and @nx/* are
// excluded with negation patterns because they move together only through
// `nx migrate`. Fails when a pnpm-workspace.yaml, an `overrides` block, a
// dependency's major (0.x minor included) or an nx version changes, or when the
// bump introduces pin drift.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import {
  DEP_SECTIONS,
  PNPM,
  PNPM_LOCKFILE,
  WORKSPACE_FILE,
  abs,
  changedFiles,
  guardViolations,
  isAlignClean,
  majorKey,
  pnpmLockVersions,
  readOrNull,
  reportPathArg,
  runJson,
  snapshot,
  table,
  walkPackageJsons,
} from './dependency-update-guards.mjs';

const WORKSPACE_DIR = abs('projects/nx-workspace');
const LOCKFILE_PATH = join(WORKSPACE_DIR, PNPM_LOCKFILE);
const NX_EXCLUDES = ['!nx', '!@nx/*'];
const isNxPackage = name => name === 'nx' || name.startsWith('@nx/');

const reportPath = reportPathArg(process.argv.slice(2));

const manifestDeps = text => {
  if (text === null) return new Map();
  const manifest = JSON.parse(text);
  return new Map(
    DEP_SECTIONS.flatMap(section =>
      Object.entries(manifest[section] ?? {}).map(([name, spec]) => [
        `${section}\0${name}`,
        { name, spec },
      ]),
    ),
  );
};

const nxLockVersions = () =>
  pnpmLockVersions(WORKSPACE_DIR)
    .filter(([name]) => isNxPackage(name))
    .map(([name, version]) => `${name}@${version}`)
    .sort()
    .join('\n');

const lockfileOverrides = text =>
  text?.match(/^overrides:\n(?: .*\n)*/m)?.[0] ?? '';

const projectName = file =>
  relative(WORKSPACE_DIR, dirname(file)) || '(workspace root)';

// Groups every changed specifier by package and move, listing its manifests.
const bumpedDependencies = (files, before) => {
  const bumps = new Map();
  for (const file of files.filter(f => f.endsWith('package.json'))) {
    const was = manifestDeps(before.get(file));
    for (const [key, { name, spec }] of manifestDeps(readOrNull(file))) {
      const from = was.get(key)?.spec;
      if (!from || from === spec) continue;
      const id = `${name}\0${from}\0${spec}`;
      const bump = bumps.get(id) ?? { name, from, to: spec, projects: [] };
      bump.projects.push(projectName(file));
      bumps.set(id, bump);
    }
  }
  return [...bumps.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.from.localeCompare(b.from),
  );
};

// `current` is only present when node_modules is installed; `wanted` is the
// highest in-range version, which is what the lockfile holds after the update.
const availableMajors = () =>
  Object.entries(
    runJson(PNPM, ['outdated', '-r', '--format', 'json'], WORKSPACE_DIR),
  )
    .map(([name, { current, wanted, latest }]) => ({
      name,
      current: current ?? wanted,
      latest,
    }))
    .filter(
      ({ current, latest }) =>
        current && latest && majorKey(current) !== majorKey(latest),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

const initialAlignClean = isAlignClean();
const initialFiles = snapshot([
  LOCKFILE_PATH,
  join(WORKSPACE_DIR, WORKSPACE_FILE),
  ...walkPackageJsons(WORKSPACE_DIR),
]);
const initialNx = nxLockVersions();

// --lockfile-only runs no lifecycle scripts and leaves node_modules alone.
execFileSync(PNPM, ['update', '-r', '--lockfile-only', ...NX_EXCLUDES], {
  cwd: WORKSPACE_DIR,
  stdio: 'inherit',
});

const changed = changedFiles(initialFiles);
const bumps = bumpedDependencies(changed, initialFiles);
const majors = availableMajors();

const violations = guardViolations(initialFiles, initialAlignClean);
const nxBumps = bumps.filter(({ name }) => isNxPackage(name));
if (nxBumps.length)
  violations.push(
    `nx specifiers changed: ${nxBumps.map(b => `${b.name} ${b.from} -> ${b.to}`).join(', ')}`,
  );
if (nxLockVersions() !== initialNx)
  violations.push('the lockfile nx/@nx/* versions changed');
if (
  lockfileOverrides(readFileSync(LOCKFILE_PATH, 'utf8')) !==
  lockfileOverrides(initialFiles.get(LOCKFILE_PATH))
)
  violations.push(`${PNPM_LOCKFILE} overrides changed`);

const report = [
  `### Bumped direct dependencies (${bumps.length})`,
  '',
  ...(bumps.length
    ? table(
        ['Package', 'From → to', 'Declared in'],
        bumps.map(b => [
          b.name,
          `${b.from} → ${b.to}`,
          b.projects.sort().join(', '),
        ]),
      )
    : ['None.']),
  '',
  `### Available majors (${majors.length})`,
  '',
  ...(majors.length
    ? [
        'Not applied: each needs a manual migration (nx and `@nx/*` through `pnpm nx:migrate`).',
        '',
        ...table(
          ['Package', 'Current', 'Latest'],
          majors.map(m => [m.name, m.current, m.latest]),
        ),
      ]
    : ['None.']),
].join('\n');

if (reportPath) writeFileSync(reportPath, `${report}\n`);
console.log(`\n${report}`);

if (violations.length) {
  console.error(
    `\nUPDATE_MINOR_GUARD_FAILED:\n${violations.map(v => `- ${v}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(
  changed.length
    ? `\nUPDATE_MINOR_CHANGED: ${bumps.length} direct dependency bumps across ${changed.length} files.`
    : '\nUPDATE_MINOR_CLEAN: nothing to update in range.',
);
