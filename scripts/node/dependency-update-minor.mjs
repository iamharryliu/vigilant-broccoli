#!/usr/bin/env node
// Applies every in-range minor and patch update in the nx-workspace, then bumps
// exact pins within their major, and reports the bumped direct dependencies,
// the held exact pins and the majors left for a manual migration.
//
//   node scripts/node/dependency-update-minor.mjs [--report <file>]
//
// Ranged specifiers move through one `pnpm update -r --lockfile-only '!nx'
// '!@nx/*'` with no names, versions or ranges, so pnpm stays inside each
// existing semver range and only picks releases older than the one-day
// minimumReleaseAge (projects/nx-workspace/CONTEXT.md). pnpm leaves exact
// specifiers (`19.2.7`) alone there, so each exact pin in a dependencies,
// devDependencies or optionalDependencies section (never peerDependencies)
// gets the newest stable, non-deprecated release in its major (0.x: minor)
// published at least EXACT_PIN_MIN_AGE_DAYS ago, all applied in a second,
// single `pnpm update -r --lockfile-only <name>@<version>...` so every importer
// declaring a pin moves together and stays exact. nx and @nx/* are excluded
// from both because they move together only through `nx migrate`. Fails when
// a pnpm-workspace.yaml, an `overrides` block, a dependency's major (0.x minor
// included) or an nx version changes, an exact specifier stops being exact, or
// the bump introduces pin drift.
import { execFile, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { promisify } from 'node:util';
import {
  DEP_SECTIONS,
  PNPM,
  PNPM_LOCKFILE,
  WORKSPACE_FILE,
  abs,
  changedFiles,
  fromRoot,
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

// Published React libs keep a major peer range (root CONTEXT.md), so peer pins
// are never bumped here.
const EXACT_PIN_SECTIONS = DEP_SECTIONS.filter(s => s !== 'peerDependencies');
const EXACT_SPEC = /^\d+\.\d+\.\d+$/;
const isExact = spec => EXACT_SPEC.test(spec);
// Clears pnpm 11's one-day minimumReleaseAge: under minimumReleaseAgeStrict an
// explicit too-new version fails with ERR_PNPM_NO_MATURE_MATCHING_VERSION.
const EXACT_PIN_MIN_AGE_DAYS = 2;
const REGISTRY_CONCURRENCY = 8;
const DAY_MS = 24 * 60 * 60 * 1000;
const EXACT_PIN_HOLDS = {
  // 57a3b8f0c pinned it to clear critical Dependabot alerts and added the
  // version-specific minimumReleaseAgeExclude entry; neither records why the
  // exact version must stay.
  verdaccio: 'release-age exclude entry pins this version; review by hand',
};

const reportPath = reportPathArg(process.argv.slice(2));
const execFileAsync = promisify(execFile);

const manifestDeps = (text, sections = DEP_SECTIONS) => {
  if (text === null) return new Map();
  const manifest = JSON.parse(text);
  return new Map(
    sections.flatMap(section =>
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

// Directories pnpm treats as workspace projects; a manifest outside
// pnpm-workspace.yaml's globs is never moved by `pnpm update -r`.
const lockfileImporters = text =>
  new Set(
    [
      ...(text.split(/^importers:\n/m)[1]?.split(/^\S/m)[0] ?? '').matchAll(
        /^ {2}'?([^\s':]+)'?:/gm,
      ),
    ].map(([, dir]) => dir),
  );

const projectDir = file => relative(WORKSPACE_DIR, dirname(file)) || '.';
const projectName = file =>
  relative(WORKSPACE_DIR, dirname(file)) || '(workspace root)';

const compareVersions = (a, b) => {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

// name -> version -> { projects, inWorkspace } for every exact pin.
const collectExactPins = (files, importers) => {
  const pins = new Map();
  for (const file of files) {
    for (const { name, spec } of manifestDeps(
      readOrNull(file),
      EXACT_PIN_SECTIONS,
    ).values()) {
      if (!isExact(spec) || isNxPackage(name)) continue;
      const versions = pins.get(name) ?? new Map();
      const pin = versions.get(spec) ?? { projects: [], inWorkspace: false };
      pin.projects.push(projectName(file));
      pin.inWorkspace ||= importers.has(projectDir(file));
      versions.set(spec, pin);
      pins.set(name, versions);
    }
  }
  return pins;
};

const mapBounded = async (items, limit, fn) => {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
};

const pnpmView = async args => {
  const { stdout } = await execFileAsync(PNPM, ['view', ...args, '--json'], {
    cwd: WORKSPACE_DIR,
    maxBuffer: 256 * 1024 * 1024,
  });
  return stdout.trim() ? JSON.parse(stdout) : null;
};

// Newest stable, non-deprecated, mature release newer than `current` in its
// major; `newer` counts the candidates before the deprecation check.
const exactPinTarget = async (name, current, cutoff) => {
  const { time = {}, versions = [] } = await pnpmView([
    name,
    'time',
    'versions',
  ]);
  const candidates = versions
    .filter(
      v =>
        isExact(v) &&
        majorKey(v) === majorKey(current) &&
        compareVersions(v, current) > 0 &&
        Date.parse(time[v]) <= cutoff,
    )
    .sort((a, b) => compareVersions(b, a));
  for (const candidate of candidates)
    if (!(await pnpmView([`${name}@${candidate}`, 'deprecated'])))
      return { target: candidate, newer: candidates.length };
  return { target: undefined, newer: candidates.length };
};

// Plans the exact bumps: pnpm applies one spec per name to every importer, so
// a name whose workspace importers disagree is reported, never unified.
const planExactBumps = async pins => {
  const cutoff = Date.now() - EXACT_PIN_MIN_AGE_DAYS * DAY_MS;
  const held = [];
  const divergent = [];
  const skipped = [];
  const outside = new Map();
  const lookups = [];
  for (const [name, versions] of [...pins].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const workspaceVersions = [...versions]
      .filter(([, pin]) => pin.inWorkspace)
      .map(([version]) => version);
    if (versions.size > 1)
      divergent.push({
        name,
        versions: [...versions].map(([version, pin]) => ({ version, ...pin })),
        bumped: workspaceVersions.length === 1,
      });
    if (EXACT_PIN_HOLDS[name])
      held.push({
        name,
        versions: [...versions.keys()],
        reason: EXACT_PIN_HOLDS[name],
      });
    else if (workspaceVersions.length === 1)
      lookups.push({ name, current: workspaceVersions[0] });
    else if (!workspaceVersions.length)
      for (const [version, pin] of versions)
        for (const project of pin.projects)
          outside.set(project, [
            ...(outside.get(project) ?? []),
            `${name}@${version}`,
          ]);
  }
  const results = await mapBounded(
    lookups,
    REGISTRY_CONCURRENCY,
    async ({ name, current }) => {
      try {
        const { target, newer } = await exactPinTarget(name, current, cutoff);
        if (!target && newer)
          skipped.push({
            name,
            reason: `all ${newer} newer mature releases in ${current}'s major are deprecated`,
          });
        return target ? `${name}@${target}` : null;
      } catch (error) {
        const message = String(error.stderr || error.message)
          .trim()
          .split('\n')[0];
        skipped.push({ name, reason: `registry lookup failed: ${message}` });
        return null;
      }
    },
  );
  return {
    specs: results.filter(Boolean),
    held,
    divergent,
    skipped: skipped.sort((a, b) => a.name.localeCompare(b.name)),
    outside: [...outside].sort(([a], [b]) => a.localeCompare(b)),
  };
};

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

const exactnessViolations = (files, before) =>
  files
    .filter(f => f.endsWith('package.json'))
    .flatMap(file => {
      const now = manifestDeps(readOrNull(file));
      return [...manifestDeps(before.get(file))]
        .filter(
          ([key, { spec }]) =>
            isExact(spec) && now.has(key) && !isExact(now.get(key).spec),
        )
        .map(
          ([key, { name, spec }]) =>
            `${fromRoot(file)}: ${key.split('\0')[0]} ${name} is no longer exact: ${spec} -> ${now.get(key).spec}`,
        );
    });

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
const manifests = walkPackageJsons(WORKSPACE_DIR);
const initialFiles = snapshot([
  LOCKFILE_PATH,
  join(WORKSPACE_DIR, WORKSPACE_FILE),
  ...manifests,
]);
const initialNx = nxLockVersions();

const exactPlan = await planExactBumps(
  collectExactPins(
    manifests,
    lockfileImporters(initialFiles.get(LOCKFILE_PATH)),
  ),
);

// --lockfile-only runs no lifecycle scripts and leaves node_modules alone.
const pnpmUpdate = selectors =>
  execFileSync(PNPM, ['update', '-r', '--lockfile-only', ...selectors], {
    cwd: WORKSPACE_DIR,
    stdio: 'inherit',
  });
pnpmUpdate(NX_EXCLUDES);
// pnpm keeps an exact specifier exact when given an explicit version.
if (exactPlan.specs.length) pnpmUpdate(exactPlan.specs);

const changed = changedFiles(initialFiles);
const bumps = bumpedDependencies(changed, initialFiles);
const majors = availableMajors();

const violations = guardViolations(initialFiles, initialAlignClean);
violations.push(...exactnessViolations(changed, initialFiles));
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

const exactBumpCount = bumps.filter(b => isExact(b.from)).length;
const listOrNone = items => (items.length ? items : ['None.']);

const report = [
  `### Bumped direct dependencies (${bumps.length}, ${exactBumpCount} exact)`,
  '',
  ...(bumps.length
    ? table(
        ['Package', 'From → to', 'Pin', 'Declared in'],
        bumps.map(b => [
          b.name,
          `${b.from} → ${b.to}`,
          isExact(b.from) ? 'exact' : 'range',
          b.projects.sort().join(', '),
        ]),
      )
    : ['None.']),
  '',
  `### Held exact pins (${exactPlan.held.length})`,
  '',
  ...listOrNone(
    exactPlan.held.map(
      h => `- \`${h.name}\` ${h.versions.join(', ')}: ${h.reason}.`,
    ),
  ),
  ...(exactPlan.divergent.length
    ? [
        '',
        `### Divergent exact pins (${exactPlan.divergent.length})`,
        '',
        'Pinned to different versions in different manifests; not unified. Only manifests inside the pnpm workspace move with `pnpm update -r`.',
        '',
        ...exactPlan.divergent.map(
          d =>
            `- \`${d.name}\` ${d.bumped ? '(workspace pin bumped)' : '(held: workspace importers disagree)'}: ${d.versions
              .map(
                v =>
                  `${v.version} in ${v.projects.sort().join(', ')}${v.inWorkspace ? '' : ' (outside the pnpm workspace)'}`,
              )
              .join('; ')}`,
        ),
      ]
    : []),
  ...(exactPlan.skipped.length
    ? [
        '',
        `### Skipped exact pins (${exactPlan.skipped.length})`,
        '',
        ...exactPlan.skipped.map(s => `- \`${s.name}\`: ${s.reason}.`),
      ]
    : []),
  ...(exactPlan.outside.length
    ? [
        '',
        `### Exact pins outside the pnpm workspace (${exactPlan.outside.length})`,
        '',
        'Not matched by `pnpm-workspace.yaml`, so `pnpm update -r` never moves them.',
        '',
        ...exactPlan.outside.map(
          ([project, specs]) =>
            `- ${project}: ${specs.map(s => `\`${s}\``).join(', ')}`,
        ),
      ]
    : []),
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
    ? `\nUPDATE_MINOR_CHANGED: ${bumps.length} direct dependency bumps (${exactBumpCount} exact) across ${changed.length} files.`
    : '\nUPDATE_MINOR_CLEAN: nothing to update in range or within exact pins’ majors.',
);
