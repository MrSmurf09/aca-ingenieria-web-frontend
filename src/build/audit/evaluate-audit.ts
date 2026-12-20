// What `bun audit --json` prints: advisories keyed by package. It carries no installed version and no fix version.
export type Severity = 'low' | 'moderate' | 'high' | 'critical';

export interface AuditAdvisory {
  id: number;
  url: string;
  title: string;
  severity: Severity;
  vulnerable_versions: string;
}

export type AuditReport = Record<string, AuditAdvisory[]>;

// One accepted finding of `audit-allowlist.json`.
export interface AllowlistEntry {
  id: string;
  package: string;
  reason: string;
  expires: string;
}

export interface Finding {
  package: string;
  severity: Severity;
  advisoryId: string;
  title: string;
  url: string;
  vulnerableVersions: string;
  // Derived from the vulnerable range, so it can be wrong for odd ranges: the advisory is the source of truth.
  fixedIn: string | null;
  // The finding was allowlisted but the entry reached its expiry date.
  expiredEntry?: boolean;
}

export interface AuditEvaluation {
  failures: Finding[];
  accepted: (Finding & { entry: AllowlistEntry })[];
  notFailing: Finding[];
  unused: AllowlistEntry[];
}

export class AllowlistError extends Error {}

const FAILING_SEVERITIES: Severity[] = ['high', 'critical'];
export const ALLOWLIST_MAX_DAYS = 180;
const REASON_MIN_LENGTH = 20;
const GHSA_PATTERN = /^GHSA(-[0-9a-z]{4}){3}$/i;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

// `>=2.0.0 <2.4.0` -> `2.4.0`: the upper bound of the last range is the first safe version. A range with no `<`
// bound (`<=4.3.1`, `>=3.0.0`) has no known fix.
export function fixedInOf(vulnerableVersions: string): string | null {
  const lastRange = vulnerableVersions.split('||').pop() ?? '';
  const match = /(?:^|\s)<(\d[^\s]*)/.exec(lastRange);
  return match?.[1] ?? null;
}

const advisoryIdOf = (url: string): string => url.split('/').pop() ?? url;
const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

// Checks the shape of audit-allowlist.json. The 180-day limit is measured from today: it catches a date far in the
// future, so an exception cannot quietly become permanent (a permanent one is a decision for an ADR).
export function validateAllowlist(raw: unknown, today: Date): AllowlistEntry[] {
  if (!Array.isArray(raw)) throw new AllowlistError('audit-allowlist.json must be an array.');

  const seen = new Set<string>();
  return raw.map((item: unknown, index) => {
    const entry = (item ?? {}) as Partial<AllowlistEntry>;
    const label = `audit-allowlist.json entry ${index + 1}${entry.id ? ` (${entry.id})` : ''}`;
    if (typeof entry.id !== 'string' || !GHSA_PATTERN.test(entry.id)) {
      throw new AllowlistError(`${label}: id must be a GHSA id such as GHSA-xxxx-xxxx-xxxx.`);
    }
    if (typeof entry.package !== 'string' || entry.package.trim() === '') {
      throw new AllowlistError(`${label}: package is required.`);
    }
    if (typeof entry.reason !== 'string' || entry.reason.trim().length < REASON_MIN_LENGTH) {
      throw new AllowlistError(
        `${label}: reason must explain the exception in at least ${REASON_MIN_LENGTH} characters.`
      );
    }
    if (
      typeof entry.expires !== 'string' ||
      !ISO_DATE_PATTERN.test(entry.expires) ||
      Number.isNaN(Date.parse(entry.expires))
    ) {
      throw new AllowlistError(`${label}: expires must be an ISO date (YYYY-MM-DD).`);
    }
    const days = (Date.parse(entry.expires) - Date.parse(isoDay(today))) / DAY_MS;
    if (days > ALLOWLIST_MAX_DAYS) {
      throw new AllowlistError(
        `${label}: expires is more than ${ALLOWLIST_MAX_DAYS} days ahead; an exception cannot be permanent.`
      );
    }
    const key = entry.id.toLowerCase();
    if (seen.has(key)) throw new AllowlistError(`${label}: duplicated id.`);
    seen.add(key);
    return entry as AllowlistEntry;
  });
}

// Pure: no I/O, so it is tested with stubbed reports. `high` and `critical` fail unless an unexpired allowlist entry
// for the same package and advisory accepts them; the rest is only listed.
export function evaluateAudit(
  report: AuditReport,
  allowlist: AllowlistEntry[],
  today: Date
): AuditEvaluation {
  const todayIso = isoDay(today);
  const used = new Set<AllowlistEntry>();
  const evaluation: AuditEvaluation = { failures: [], accepted: [], notFailing: [], unused: [] };

  for (const [packageName, advisories] of Object.entries(report)) {
    for (const advisory of advisories) {
      const finding: Finding = {
        package: packageName,
        severity: advisory.severity,
        advisoryId: advisoryIdOf(advisory.url),
        title: advisory.title,
        url: advisory.url,
        vulnerableVersions: advisory.vulnerable_versions,
        fixedIn: fixedInOf(advisory.vulnerable_versions),
      };
      if (!FAILING_SEVERITIES.includes(advisory.severity)) {
        evaluation.notFailing.push(finding);
        continue;
      }

      const entry = allowlist.find(
        (candidate) =>
          candidate.id.toLowerCase() === finding.advisoryId.toLowerCase() &&
          candidate.package === packageName
      );
      if (!entry) {
        evaluation.failures.push(finding);
        continue;
      }
      used.add(entry);
      if (entry.expires <= todayIso) evaluation.failures.push({ ...finding, expiredEntry: true });
      else evaluation.accepted.push({ ...finding, entry });
    }
  }

  evaluation.unused = allowlist.filter((entry) => !used.has(entry));
  return evaluation;
}

const describeFinding = (finding: Finding): string => {
  const fix = finding.fixedIn
    ? `upgrade to ${finding.fixedIn} or later (derived from ${finding.vulnerableVersions})`
    : `no fixed version known (vulnerable: ${finding.vulnerableVersions})`;
  return `  - ${finding.package} [${finding.severity}] ${finding.advisoryId}: ${finding.title}\n      fix: ${fix}\n      ${finding.url}`;
};

export function formatEvaluation(evaluation: AuditEvaluation): string {
  const lines: string[] = [];
  if (evaluation.failures.length > 0) {
    lines.push(`FAILING (${evaluation.failures.length}): high or critical advisories not accepted`);
    for (const finding of evaluation.failures) {
      lines.push(describeFinding(finding));
      if (finding.expiredEntry)
        lines.push(
          '      allowlist entry expired: renew it with a new reason and date, or fix the dependency'
        );
    }
  }
  if (evaluation.accepted.length > 0) {
    lines.push(`ACCEPTED (${evaluation.accepted.length}): allowlisted, not failing`);
    for (const finding of evaluation.accepted) {
      lines.push(
        describeFinding(finding),
        `      accepted until ${finding.entry.expires}: ${finding.entry.reason}`
      );
    }
  }
  if (evaluation.notFailing.length > 0) {
    lines.push(
      `NOT FAILING (${evaluation.notFailing.length}): moderate or low, listed so they stay visible`
    );
    for (const finding of evaluation.notFailing)
      lines.push(`  - ${finding.package} [${finding.severity}] ${finding.advisoryId}`);
  }
  for (const entry of evaluation.unused) {
    lines.push(
      `UNUSED allowlist entry ${entry.id} (${entry.package}): the advisory no longer appears, remove it`
    );
  }
  if (lines.length === 0) lines.push('No vulnerabilities found.');
  return lines.join('\n');
}
