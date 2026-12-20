// Libraries
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import type { Plugin, PluginOption } from 'vite';

// Deletes every .map under `dir` and returns how many. Used after a build that did not upload them to Sentry.
export function removeSourceMaps(dir: string): number {
  if (!existsSync(dir)) return 0;
  let removed = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    const full = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && entry.name.endsWith('.map')) {
      rmSync(full);
      removed += 1;
    }
  }
  return removed;
}

// Runs last in the build: whatever the Sentry plugin did not delete after uploading must not reach `dist`.
export function removeSourceMapsPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'remove-source-maps',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      order: 'post',
      handler() {
        removeSourceMaps(outDir);
      },
    },
  };
}

// The upload plugin exists only when SENTRY_AUTH_TOKEN is set (a build-time secret, never VITE_-prefixed, so it
// cannot reach the bundle). It deletes the maps after uploading them.
export function sentrySourceMapPlugins(source: Record<string, string | undefined>): PluginOption[] {
  const authToken = source['SENTRY_AUTH_TOKEN']?.trim();
  if (!authToken) return [];

  const org = source['SENTRY_ORG'];
  const project = source['SENTRY_PROJECT'];
  return [
    sentryVitePlugin({
      authToken,
      ...(org !== undefined && { org }),
      ...(project !== undefined && { project }),
      telemetry: false,
      sourcemaps: { filesToDeleteAfterUpload: ['**/*.map'] },
    }),
  ];
}
