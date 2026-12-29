//@ts-check
const { composePlugins, withNx } = require('@nx/next');
const SUPABASE_NEXT_ENV = require('../../libs/@vigilant-broccoli/infrastructure/src/lib/supabase-next-env.js');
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
/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  nx: { ...options },
  env: SUPABASE_NEXT_ENV,
  distDir: '../../dist/apps/hearth/.next',
  agentRules: false,
  redirects: async () => [
    { source: '/settings', destination: '/home-settings', permanent: true },
    // Printed QR labels still link to the old path.
    {
      source: '/where-is/:path*',
      destination: '/storage-manager/:path*',
      permanent: true,
    },
  ],
  transpilePackages: [
    '@fullcalendar/core',
    '@fullcalendar/react',
    '@fullcalendar/daygrid',
    '@fullcalendar/timegrid',
    '@fullcalendar/interaction',
  ],
};
const plugins = [withNx];
module.exports = composePlugins(...plugins)(nextConfig);
