import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it } from 'vitest';

import { chunkName, checkBundleSize, type BundleBudget } from './bundle-size';

const dirs: string[] = [];

// Random bytes do not compress, so a chunk's gzip size is about its raw size.
const noise = (bytes: number): Buffer => randomBytes(bytes);

const dist = (files: Record<string, number>): string => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bundle-'));
  dirs.push(dir);
  mkdirSync(path.join(dir, 'assets'));
  for (const [name, bytes] of Object.entries(files))
    writeFileSync(path.join(dir, 'assets', name), noise(bytes));
  return dir;
};

const budget: BundleBudget = { chunks: { index: 2, 'vendor-antd': 6 }, vendor: 3, other: 1 };

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('chunkName', () => {
  it('strips the content hash, even when the hash contains a dash', () => {
    expect(chunkName('index-ve-3wRJ3.js')).toBe('index');
    expect(chunkName('vendor-antd-BkyUv2SE.js')).toBe('vendor-antd');
    expect(chunkName('users-list.page-AbCdEf12.js')).toBe('users-list.page');
  });
});

describe('checkBundleSize', () => {
  it('passes when every chunk is within its limit (AC9)', () => {
    const result = checkBundleSize(
      dist({
        'index-AAAAAAAA.js': 1000,
        'vendor-antd-BBBBBBBB.js': 5000,
        'vendor-CCCCCCCC.js': 2000,
        'page-DDDDDDDD.js': 500,
      }),
      budget
    );

    expect(result.violations).toEqual([]);
    expect(result.chunks.map((chunk) => chunk.name).sort()).toEqual([
      'index',
      'page',
      'vendor',
      'vendor-antd',
    ]);
  });

  it('names the chunk and the excess when a limit is exceeded (AC9)', () => {
    const result = checkBundleSize(
      dist({ 'index-AAAAAAAA.js': 3500, 'page-DDDDDDDD.js': 500 }),
      budget
    );

    expect(result.violations).toHaveLength(1);
    expect(result.violations[0]).toMatchObject({ name: 'index', limitKb: 2 });
    expect(result.violations[0]?.sizeKb).toBeGreaterThan(2);
  });

  it('applies the vendor limit to any other vendor-* chunk and the default to the rest', () => {
    const result = checkBundleSize(
      dist({ 'vendor-react-AAAAAAAA.js': 4000, 'page-DDDDDDDD.js': 2000 }),
      budget
    );

    expect(result.violations.map((violation) => violation.name).sort()).toEqual([
      'page',
      'vendor-react',
    ]);
  });

  it('measures gzip, not raw size', () => {
    const dir = dist({});
    writeFileSync(path.join(dir, 'assets', 'index-AAAAAAAA.js'), 'a'.repeat(50_000));

    const [chunk] = checkBundleSize(dir, budget).chunks;

    expect(chunk?.sizeKb).toBeCloseTo(gzipSync('a'.repeat(50_000)).length / 1000, 3);
  });

  it('ignores files that are not scripts', () => {
    expect(checkBundleSize(dist({ 'style-AAAAAAAA.css': 9000 }), budget).chunks).toEqual([]);
  });
});
