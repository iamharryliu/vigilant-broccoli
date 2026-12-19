//@ts-check
const { createHash } = require('crypto');
const { readdirSync, statSync } = require('fs');
const { join } = require('path');
const { composePlugins, withNx } = require('@nx/next');
const SUPABASE_NEXT_ENV = require('../../../libs/@vigilant-broccoli/infrastructure/src/lib/supabase-next-env.js');
const configValues = {
  default: {},
  development: {},
};
const configuration = process.env.NX_TASK_TARGET_CONFIGURATION || 'default';
const options = {
  ...configValues.default,
  // @ts-expect-error: Ignore TypeScript error for indexing configValues with a dynamic key
  ...configValues[configuration],
};
// Playwright is a Node-only, server-side dependency of the event scraper.
// serverExternalPackages alone did not stop the webpack build from tracing
// into playwright-core and failing on its optional `chromium-bidi` require, so
// force these to be required at runtime instead of bundled.
const SERVER_ONLY_EXTERNALS = [
  'playwright',
  'playwright-core',
  'chromium-bidi',
];
// cloud-services-next (PM2, port 1338), local-services-next (PM2, port 1339)
// and music-next (PM2, port 1340) are Next.js zones: each basePath equals its
// prefix, and the matching dashboard tab or page iframes it.
const CLOUD_SERVICES_PATH = '/dev-dashboard/cloud';
const CLOUD_SERVICES_ORIGIN =
  process.env.CLOUD_SERVICES_ORIGIN || 'http://127.0.0.1:1338';
const LOCAL_SERVICES_PATH = '/dev-dashboard/local';
const LOCAL_SERVICES_ORIGIN =
  process.env.LOCAL_SERVICES_ORIGIN || 'http://127.0.0.1:1339';
const MUSIC_PATH = '/music/app';
const MUSIC_ORIGIN = process.env.MUSIC_ORIGIN || 'http://127.0.0.1:1340';
// Mirrors IS_DEMO in libs/demo/demo-mode.ts, which this CommonJS config cannot
// import. A rewrite rather than proxy.ts logic keeps real requests out of the
// proxy, which would buffer every request body (uploads) through it.
const IS_DEMO = process.env.NEXT_PUBLIC_LOCAL_MANAGER_DEMO === 'true';
// beforeFiles wins over the real route handlers; the zone rewrites are
// dropped too, since the demo never frames the zone apps.
const DEMO_API_REWRITE = {
  source: '/api/:path((?!demo/).*)',
  destination: '/api/demo/:path',
};
const LIBS_DIR = join(__dirname, '../../../libs/@vigilant-broccoli');
const LIB_SOURCE_PATTERN = /\.(tsx?|jsx?|html)$/;
// Tailwind scans lib sources by glob, but webpack's cache does not reliably
// notice a lib file being added or edited, so the built CSS misses new classes.
// Keying the cache on each lib source's path, mtime and size busts it exactly
// when a lib changes, and app-only edits keep the warm cache.
/** @type {(dir: string) => string[]} */
const listLibSources = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.name === 'node_modules') return [];
    if (entry.isDirectory()) return listLibSources(path);
    return LIB_SOURCE_PATTERN.test(entry.name) ? [path] : [];
  });
const libSourcesHash = () =>
  createHash('sha1')
    .update(
      listLibSources(LIBS_DIR)
        .sort()
        .map(path => {
          const { mtimeMs, size } = statSync(path);
          return `${path}:${mtimeMs}:${size}`;
        })
        .join('\n'),
    )
    .digest('hex');

/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  nx: { ...options },
  env: SUPABASE_NEXT_ENV,
  distDir: '../../../dist/apps/ui/local-manager-next/.next',
  agentRules: false,
  // jsdom (under isomorphic-dompurify) reads its default stylesheet from its
  // own package directory, so bundling it fails with ENOENT at build time.
  serverExternalPackages: ['better-sqlite3', 'isomorphic-dompurify'],
  // Rewrites proxy with a 30s default that resets the socket; music-next's
  // /api/spotify/graph walks every playlist and can run longer.
  experimental: { proxyTimeout: 120_000 },
  async rewrites() {
    if (IS_DEMO) return { beforeFiles: [DEMO_API_REWRITE] };
    return [
      {
        source: `${CLOUD_SERVICES_PATH}/:path*`,
        destination: `${CLOUD_SERVICES_ORIGIN}${CLOUD_SERVICES_PATH}/:path*`,
      },
      {
        source: `${LOCAL_SERVICES_PATH}/:path*`,
        destination: `${LOCAL_SERVICES_ORIGIN}${LOCAL_SERVICES_PATH}/:path*`,
      },
      {
        source: `${MUSIC_PATH}/:path*`,
        destination: `${MUSIC_ORIGIN}${MUSIC_PATH}/:path*`,
      },
    ];
  },
  webpack: (config, { isServer }) => {
    if (config.cache && typeof config.cache === 'object') {
      config.cache.version = `${config.cache.version ?? ''}|${libSourcesHash()}`;
    }
    if (isServer) {
      config.externals = [
        ...(Array.isArray(config.externals)
          ? config.externals
          : [config.externals].filter(Boolean)),
        (
          /** @type {{ request?: string }} */ { request },
          /** @type {(err?: unknown, result?: string) => void} */ cb,
        ) =>
          request &&
          SERVER_ONLY_EXTERNALS.some(
            pkg => request === pkg || request.startsWith(`${pkg}/`),
          )
            ? cb(null, `commonjs ${request}`)
            : cb(),
      ];
    }
    return config;
  },
};
const plugins = [withNx];
module.exports = composePlugins(...plugins)(nextConfig);
