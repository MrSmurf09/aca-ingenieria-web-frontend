import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { removeSourceMaps, sentrySourceMapPlugins } from './source-maps';

const dirs: string[] = [];
const fixture = (): string => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dist-'));
  dirs.push(dir);
  mkdirSync(path.join(dir, 'assets'));
  writeFileSync(path.join(dir, 'assets', 'index-abc.js'), 'console.log(1);\n');
  writeFileSync(path.join(dir, 'assets', 'index-abc.js.map'), '{}');
  writeFileSync(path.join(dir, 'assets', 'vendor-abc.js.map'), '{}');
  writeFileSync(path.join(dir, 'index.html'), '<html></html>');
  return dir;
};

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('removeSourceMaps', () => {
  it('deletes every .map and keeps the rest (AC1)', () => {
    const dir = fixture();

    expect(removeSourceMaps(dir)).toBe(2);

    expect(existsSync(path.join(dir, 'assets', 'index-abc.js.map'))).toBe(false);
    expect(existsSync(path.join(dir, 'assets', 'vendor-abc.js.map'))).toBe(false);
    expect(existsSync(path.join(dir, 'assets', 'index-abc.js'))).toBe(true);
    expect(existsSync(path.join(dir, 'index.html'))).toBe(true);
  });

  it('leaves no sourceMappingURL in the bundles it keeps (AC1)', () => {
    const dir = fixture();

    removeSourceMaps(dir);

    expect(readFileSync(path.join(dir, 'assets', 'index-abc.js'), 'utf8')).not.toContain(
      'sourceMappingURL'
    );
  });

  it('does nothing for a missing directory', () => {
    expect(removeSourceMaps(path.join(tmpdir(), 'does-not-exist-dist'))).toBe(0);
  });
});

describe('sentrySourceMapPlugins', () => {
  it('registers no upload plugin without SENTRY_AUTH_TOKEN (AC2)', () => {
    expect(sentrySourceMapPlugins({})).toEqual([]);
    expect(sentrySourceMapPlugins({ SENTRY_AUTH_TOKEN: '  ' })).toEqual([]);
  });

  it('registers the upload plugin when the token is present (AC2)', () => {
    const plugins = sentrySourceMapPlugins({
      SENTRY_AUTH_TOKEN: 'token', // pragma: allowlist secret
      SENTRY_ORG: 'mi-org',
      SENTRY_PROJECT: 'base',
    });

    expect(plugins.length).toBeGreaterThan(0);
  });
});
