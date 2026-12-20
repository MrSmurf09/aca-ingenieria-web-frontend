import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  AllowlistError,
  evaluateAudit,
  formatEvaluation,
  validateAllowlist,
  type AuditReport,
} from './evaluate-audit';

// Exit codes: 0 clean (or only accepted findings), 1 a high/critical advisory is not accepted (or the allowlist is
// invalid), 2 the audit could not run. It fails closed: an audit that did not run never looks like a clean one.
// `--allow-offline` turns the 2 into a warning and a 0; only the pre-push hook passes it.
const EXIT_OK = 0;
const EXIT_FAILING = 1;
const EXIT_COULD_NOT_RUN = 2;
const ALLOWLIST_FILE = join(import.meta.dirname, '../../audit-allowlist.json');

function readReport(): AuditReport {
  const run = spawnSync('bun', ['audit', '--json'], { encoding: 'utf8' });
  const output = run.stdout.trim();
  // A clean project may print nothing or "No vulnerabilities found" instead of `{}`.
  if (run.status === 0 && !output.startsWith('{')) return {};
  try {
    return JSON.parse(output) as AuditReport;
  } catch {
    const reason = (run.stderr || output || run.error?.message || 'no output').split('\n')[0];
    throw new Error(`bun audit did not return a report (${reason})`);
  }
}

function main(): number {
  const allowOffline = process.argv.includes('--allow-offline');
  const today = new Date();

  let allowlist;
  try {
    allowlist = existsSync(ALLOWLIST_FILE)
      ? validateAllowlist(JSON.parse(readFileSync(ALLOWLIST_FILE, 'utf8')), today)
      : [];
  } catch (error) {
    console.error(
      error instanceof AllowlistError
        ? error.message
        : `audit-allowlist.json is not valid JSON: ${String(error)}`
    );
    return EXIT_FAILING;
  }

  let report: AuditReport;
  try {
    report = readReport();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (allowOffline) {
      console.warn(`audit skipped: ${message}. Run \`bun run audit\` when the network is back.`);
      return EXIT_OK;
    }
    console.error(`audit could not run: ${message}`);
    return EXIT_COULD_NOT_RUN;
  }

  const evaluation = evaluateAudit(report, allowlist, today);
  console.log(formatEvaluation(evaluation));
  return evaluation.failures.length > 0 ? EXIT_FAILING : EXIT_OK;
}

process.exit(main());
