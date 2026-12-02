// Builds the PR preview: a static, browser-storage-only export of Tasks for
// Cloudflare Pages. A static export cannot contain the API routes, the runtime
// config route, the proxy or the sign-in pages, so they are left out of a
// throwaway copy of the app (never the working tree) before `next build`.
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const APP_DIR = resolve(import.meta.dirname, '..');
const PREVIEW_DIR = resolve(APP_DIR, '../tasks-next-preview');
const COPIED = [
  'src',
  'libs',
  'tsconfig.json',
  'postcss.config.js',
  'tailwind.config.js',
];
const SERVER_ONLY = [
  'src/proxy.ts',
  'src/app/api',
  'src/app/auth',
  'src/app/embed',
  'src/app/login',
  'src/app/settings',
  'src/app/runtime-config.js',
];
const NEXT_CONFIG = `const { composePlugins, withNx } = require('@nx/next');

module.exports = composePlugins(withNx)({
  nx: {},
  output: 'export',
  distDir: '../../../dist/apps/ui/tasks-next-preview',
  agentRules: false,
});
`;

rmSync(PREVIEW_DIR, { recursive: true, force: true });
try {
  for (const entry of COPIED)
    cpSync(resolve(APP_DIR, entry), resolve(PREVIEW_DIR, entry), {
      recursive: true,
    });
  for (const entry of SERVER_ONLY)
    rmSync(resolve(PREVIEW_DIR, entry), { recursive: true, force: true });
  writeFileSync(resolve(PREVIEW_DIR, 'next.config.js'), NEXT_CONFIG);

  const { status } = spawnSync('npx', ['next', 'build', '--webpack'], {
    cwd: PREVIEW_DIR,
    stdio: 'inherit',
    env: { ...process.env, NEXT_PUBLIC_TASKS_PREVIEW: 'true' },
  });
  process.exitCode = status ?? 1;
} finally {
  rmSync(PREVIEW_DIR, { recursive: true, force: true });
}
