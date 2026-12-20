// Fails the build when a chunk is over its budget. Usage: bun build/check-bundle-size.ts [distDir] [budget.json]
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { checkBundleSize, type BundleBudget } from './bundle-size';

const distDir = path.resolve(process.argv[2] ?? 'dist');
const budgetFile = path.resolve(
  process.argv[3] ?? path.join(import.meta.dirname, 'bundle-budget.json')
);
const budget = JSON.parse(readFileSync(budgetFile, 'utf8')) as BundleBudget;

const { chunks, violations } = checkBundleSize(distDir, budget);

for (const chunk of [...chunks].sort((a, b) => b.sizeKb - a.sizeKb).slice(0, 12)) {
  const mark = chunk.sizeKb > chunk.limitKb ? 'OVER' : 'ok  ';
  console.log(
    `${mark} ${chunk.name.padEnd(28)} ${chunk.sizeKb.toFixed(1).padStart(7)} kB gzip (limit ${chunk.limitKb} kB)`
  );
}

if (violations.length > 0) {
  for (const chunk of violations) {
    console.error(
      `Bundle budget exceeded: ${chunk.name} is ${chunk.sizeKb.toFixed(1)} kB gzip, limit ${chunk.limitKb} kB (${chunk.file}).`
    );
  }
  process.exit(1);
}
