// Shared helpers for the deterministic lockfile-bump scripts
// (dependency-audit-fix.mjs, dependency-update-minor.mjs): file snapshots,
// pnpm lockfile parsing, Markdown tables and the guards every bump must pass.
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const PNPM = 'pnpm';
export const WORKSPACE_FILE = 'pnpm-workspace.yaml';
export const PNPM_LOCKFILE = 'pnpm-lock.yaml';
export const DEP_SECTIONS = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
];
const WALK_SKIP = new Set(['node_modules', '.git', '.nx', '.next', 'dist']);
const ALIGN_SCRIPT = join(REPO_ROOT, 'scripts/node/align-dependency-pins.mjs');
const ALIGN_CLEAN = 'DRIFT_CLEAN';

export const abs = path => join(REPO_ROOT, path);
export const fromRoot = path => relative(REPO_ROOT, path) || '.';
export const readOrNull = path =>
  existsSync(path) ? readFileSync(path, 'utf8') : null;

export const reportPathArg = args => {
  const index = args.indexOf('--report');
  return index === -1 ? null : args[index + 1];
};

export const walkPackageJsons = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return WALK_SKIP.has(entry.name) ? [] : walkPackageJsons(path);
    return entry.name === 'package.json' ? [path] : [];
  });

export const snapshot = files =>
  new Map(files.map(file => [file, readOrNull(file)]));

export const changedFiles = before =>
  [...before]
    .filter(([file, text]) => readOrNull(file) !== text)
    .map(([f]) => f);

export const restore = before => {
  for (const [file, text] of before) {
    if (readOrNull(file) === text) continue;
    if (text === null) rmSync(file);
    else writeFileSync(file, text);
  }
};

export const runJson = (command, commandArgs, cwd) => {
  // Audits and `pnpm outdated` exit non-zero whenever they find something, so
  // only the output counts.
  const result = spawnSync(command, commandArgs, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error(
      `${command} ${commandArgs.join(' ')} in ${fromRoot(cwd)} returned no JSON (exit ${result.status}): ${(result.stderr || result.stdout).slice(0, 500)}`,
    );
  }
};

// [name, version] for every entry in a pnpm lockfile's `packages:` section.
export const pnpmLockVersions = dir => {
  const text = readFileSync(join(dir, PNPM_LOCKFILE), 'utf8');
  const section = text.split(/^packages:\n/m)[1]?.split(/^\S/m)[0] ?? '';
  return [
    ...section.matchAll(/^ {2}'?((?:@[^/\s]+\/)?[^@\s']+)@([^('\s:]+)/gm),
  ].map(([, name, version]) => [name, version]);
};

const dependencyRanges = text => {
  if (text === null) return {};
  const manifest = JSON.parse(text);
  return {
    overrides: JSON.stringify([
      manifest.overrides,
      manifest.pnpm?.overrides,
      manifest.resolutions,
    ]),
    ranges: DEP_SECTIONS.flatMap(section =>
      Object.entries(manifest[section] ?? {}).map(([name, spec]) => [
        `${section} ${name}`,
        spec,
      ]),
    ),
  };
};

// Under caret semantics a 0.x minor is breaking, so it counts as a major.
export const majorKey = version => {
  const [major, minor] = version.match(/\d+(\.\d+)?/)?.[0].split('.') ?? [];
  return major === '0' ? `0.${minor}` : major;
};

const manifestViolations = (file, before) => {
  const was = dependencyRanges(before);
  const now = dependencyRanges(readOrNull(file));
  const violations = [];
  if (was.overrides !== now.overrides) violations.push('overrides changed');
  const wasRanges = new Map(was.ranges);
  const nowRanges = new Map(now.ranges);
  for (const name of new Set([...wasRanges.keys(), ...nowRanges.keys()])) {
    const from = wasRanges.get(name);
    const to = nowRanges.get(name);
    if (from === to) continue;
    if (!from || !to) violations.push(`${name} ${from ? 'removed' : 'added'}`);
    // `pnpm update` rewrites a digit-less range such as `*` to a caret on the
    // version already locked, which narrows it rather than moving a major.
    else if (/\d/.test(from) && majorKey(from) !== majorKey(to))
      violations.push(`${name} major changed: ${from} -> ${to}`);
  }
  return violations.map(violation => `${fromRoot(file)}: ${violation}`);
};

export const isAlignClean = () =>
  execFileSync(process.execPath, [ALIGN_SCRIPT, '--check'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  }).includes(ALIGN_CLEAN);

// Fails a bump that touched a pnpm-workspace.yaml, an `overrides` block or a
// dependency's major, or that introduced pin drift on an aligned tree.
export const guardViolations = (initialFiles, wasAlignClean) => {
  const violations = changedFiles(initialFiles).flatMap(file => {
    if (file.endsWith(WORKSPACE_FILE))
      return [`${fromRoot(file)} was modified or created`];
    if (file.endsWith('package.json'))
      return manifestViolations(file, initialFiles.get(file));
    return [];
  });
  if (wasAlignClean && !isAlignClean())
    violations.push(
      'the bump introduced app/lib pin drift (pnpm deps:align-pins:check)',
    );
  return violations;
};

const cell = value => String(value || '—').replaceAll('|', '\\|');
const row = cells => `| ${cells.map(cell).join(' | ')} |`;
export const table = (headers, rows) => [
  row(headers),
  row(headers.map(() => '---')),
  ...rows.map(row),
];
