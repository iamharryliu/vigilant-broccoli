import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: __dirname,
  cacheDir:
    '../../../node_modules/.vite/libs/@vigilant-broccoli/react-lib-checklist',
  resolve: { tsconfigPaths: true },
  test: {
    watch: false,
    globals: true,
    environment: 'node',
    // A zone west of UTC is where date-only values parsed as instants shift a day back.
    env: { TZ: 'America/Los_Angeles' },
    include: ['src/**/*.{test,spec}.ts'],
    reporters: ['default'],
  },
});
