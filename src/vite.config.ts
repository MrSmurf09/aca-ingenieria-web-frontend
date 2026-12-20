import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import svgr from 'vite-plugin-svgr';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { removeSourceMapsPlugin, sentrySourceMapPlugins } from './build/source-maps.ts';

export default defineConfig({
  plugins: [
    react(),
    svgr(),
    tailwindcss(),
    ...sentrySourceMapPlugins(process.env),
    removeSourceMapsPlugin(),
    // `bun run build:analyze` writes the size report outside dist, so it is never served.
    ...(process.env['ANALYZE'] === 'true'
      ? [
          visualizer({
            filename: path.resolve(import.meta.dirname, 'reports/bundle.html'),
            gzipSize: true,
          }),
        ]
      : []),
  ],
  test: {
    // Playwright owns e2e/tests (files are *.e2e.ts); only the unit tests of its support code (e2e/support/*.test.ts) run here.
    exclude: [...configDefaults.exclude, 'e2e/tests/**'],
    environment: 'node',
    globals: false,
    setupFiles: ['./vitest-setup.ts'],
    env: {
      // Fixed values so MSW handlers can match an absolute URL — real env
      // files aren't loaded under Vitest.
      VITE_API_URL: 'http://localhost:3001',
      VITE_API: '/api/v1',
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "${path.resolve(import.meta.dirname, 'src/shared/styles/functions.scss')}" as *;`,
      },
    },
  },
  server: {
    host: true,
    strictPort: true,
    port: 5173,
    watch: {
      usePolling: true,
    },
  },
  resolve: {
    alias: {
      '@assets': path.resolve(import.meta.dirname, 'src/assets'),
      '@app': path.resolve(import.meta.dirname, 'src/app'),
      '@features': path.resolve(import.meta.dirname, 'src/features'),
      '@shared': path.resolve(import.meta.dirname, 'src/shared'),
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    // Maps are generated (the bundle carries no sourceMappingURL) and never shipped: they are uploaded to Sentry when
    // SENTRY_AUTH_TOKEN is set and deleted from dist either way (build/source-maps.ts).
    sourcemap: 'hidden',
    // antd + its @rc-component/@ant-design internals land in one vendor
    // chunk around 1MB raw — that's the library's real footprint, not
    // something manualChunks splitting further would shrink.
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('antd') || id.includes('@ant-design') || id.includes('@rc-component')) {
            return 'vendor-antd';
          }
          if (
            id.includes('react-dom') ||
            id.includes('/react/') ||
            id.includes('react-router') ||
            id.includes('react-redux') ||
            id.includes('@reduxjs') ||
            id.includes('immer')
          ) {
            return 'vendor-react';
          }
          if (id.includes('i18next')) return 'vendor-i18n';
          if (id.includes('dayjs')) return 'vendor-dayjs';
          if (id.includes('@sentry')) return 'vendor-sentry';
          return 'vendor';
        },
      },
    },
  },
});
