// Libraries
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

// Limits in kB of gzip (1 kB = 1000 bytes, as Vite prints them). Resolution: the exact chunk name, then any other
// `vendor-*` chunk, then everything else (the lazy pages).
export interface BundleBudget {
  chunks: Record<string, number>;
  vendor: number;
  other: number;
}

export interface ChunkSize {
  name: string;
  file: string;
  sizeKb: number;
  limitKb: number;
}

export interface BundleReport {
  chunks: ChunkSize[];
  violations: ChunkSize[];
}

// `index-ve-3wRJ3.js` -> `index`: the content hash is the last 8 characters (they may include a dash).
export function chunkName(file: string): string {
  return file.replace(/-[\w-]{8}\.js$/, '');
}

function limitFor(name: string, budget: BundleBudget): number {
  const exact = budget.chunks[name];
  if (exact !== undefined) return exact;
  return name.startsWith('vendor') ? budget.vendor : budget.other;
}

export function checkBundleSize(distDir: string, budget: BundleBudget): BundleReport {
  const assetsDir = path.join(distDir, 'assets');
  const chunks = readdirSync(assetsDir)
    .filter((file) => file.endsWith('.js'))
    .map((file): ChunkSize => {
      const name = chunkName(file);
      return {
        name,
        file,
        sizeKb: gzipSync(readFileSync(path.join(assetsDir, file))).length / 1000,
        limitKb: limitFor(name, budget),
      };
    });

  return { chunks, violations: chunks.filter((chunk) => chunk.sizeKb > chunk.limitKb) };
}
