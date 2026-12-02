import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { viteStaticCopy } from 'vite-plugin-static-copy';

const EDITABLE_MODE = 'editable';
const ICON_FILES = ['public/favicon.svg', 'public/apple-touch-icon.png'];

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  // The editing build runs next to the live notes folder, so it must not ship
  // the snapshot of the notes that `public/` may still hold from a deploy build.
  publicDir: mode === EDITABLE_MODE ? false : 'public',
  base: process.env.VITE_BASE_PATH ?? '/',
  cacheDir: '../../../node_modules/.vite/docs-md',
  server: {
    port: 3000,
    host: 'localhost',
  },
  preview: {
    port: 3000,
    host: 'localhost',
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        { src: '*.md', dest: '.' },
        ...(mode === EDITABLE_MODE
          ? ICON_FILES.map(src => ({
              src,
              dest: '.',
              rename: { stripBase: true as const },
            }))
          : []),
      ],
      silent: true,
    }),
  ],
  build: {
    outDir: '../../../dist/docs-md',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  define: {
    'import.meta.vitest': undefined,
  },
}));
