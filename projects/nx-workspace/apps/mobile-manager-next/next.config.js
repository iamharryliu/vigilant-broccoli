//@ts-check
const { composePlugins, withNx } = require('@nx/next');
const SUPABASE_NEXT_ENV = require('../../libs/@vigilant-broccoli/infrastructure/src/lib/supabase-next-env.js');
const configValues = {
  default: {},
  development: {},
};
const configuration = process.env.NX_TASK_TARGET_CONFIGURATION || 'default';
// Mirrors IS_DEMO in libs/demo/demo-mode.ts. beforeFiles wins over the real
// route handlers, so in demo mode every /api/* call reaches the demo route.
const IS_DEMO = process.env.NEXT_PUBLIC_MOBILE_MANAGER_DEMO === 'true';
const DEMO_API_REWRITE = {
  source: '/api/:path((?!demo/).*)',
  destination: '/api/demo/:path',
};
const options = {
  ...configValues.default,
  // @ts-expect-error: Ignore TypeScript error for indexing configValues with a dynamic key
  ...configValues[configuration],
};
/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  nx: { ...options },
  env: SUPABASE_NEXT_ENV,
  distDir: '../../dist/apps/mobile-manager-next/.next',
  agentRules: false,
  async rewrites() {
    return IS_DEMO ? { beforeFiles: [DEMO_API_REWRITE] } : [];
  },
};
const plugins = [withNx];
module.exports = composePlugins(...plugins)(nextConfig);
