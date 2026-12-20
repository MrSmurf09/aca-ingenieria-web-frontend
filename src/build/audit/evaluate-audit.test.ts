import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  AllowlistError,
  evaluateAudit,
  fixedInOf,
  formatEvaluation,
  validateAllowlist,
  type AllowlistEntry,
  type AuditReport,
} from './evaluate-audit';

const TODAY = new Date('2026-10-29T12:00:00Z');

const advisory = (overrides: Partial<AuditReport[string][number]> = {}) => ({
  id: 1243074,
  url: 'https://github.com/advisories/GHSA-27r3-jxmh-p828',
  title: 'body-parser vulnerable to Denial of Service',
  severity: 'high' as const,
  vulnerable_versions: '>=2.0.0 <2.4.0',
  ...overrides,
});

const entry = (overrides: Partial<AllowlistEntry> = {}): AllowlistEntry => ({
  id: 'GHSA-27r3-jxmh-p828',
  package: 'body-parser',
  reason: 'Not reachable: no route accepts compressed bodies from clients.',
  expires: '2026-12-31',
  ...overrides,
});

describe('evaluateAudit', () => {
  it('fails on a high advisory and names the package, the advisory and the fix version (AC1)', () => {
    const result = evaluateAudit({ 'body-parser': [advisory()] }, [], TODAY);

    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toMatchObject({
      package: 'body-parser',
      advisoryId: 'GHSA-27r3-jxmh-p828',
      severity: 'high',
      fixedIn: '2.4.0',
    });
    const text = formatEvaluation(result);
    expect(text).toContain('body-parser');
    expect(text).toContain('GHSA-27r3-jxmh-p828');
    expect(text).toContain('2.4.0');
  });

  it('fails on critical and only lists moderate and low', () => {
    const result = evaluateAudit(
      {
        a: [
          advisory({
            severity: 'critical',
            url: 'https://github.com/advisories/GHSA-aaaa-aaaa-aaaa',
          }),
        ],
        b: [
          advisory({
            severity: 'moderate',
            url: 'https://github.com/advisories/GHSA-bbbb-bbbb-bbbb',
          }),
        ],
        c: [
          advisory({ severity: 'low', url: 'https://github.com/advisories/GHSA-cccc-cccc-cccc' }),
        ],
      },
      [],
      TODAY
    );

    expect(result.failures.map((finding) => finding.package)).toEqual(['a']);
    expect(result.notFailing.map((finding) => finding.package).sort()).toEqual(['b', 'c']);
  });

  it('reports an allowlisted advisory without failing (AC2)', () => {
    const result = evaluateAudit({ 'body-parser': [advisory()] }, [entry()], TODAY);

    expect(result.failures).toEqual([]);
    expect(result.accepted).toHaveLength(1);
    expect(result.accepted[0]?.entry.expires).toBe('2026-12-31');
  });

  it('fails again once the entry reached its expiry date (AC2)', () => {
    const result = evaluateAudit(
      { 'body-parser': [advisory()] },
      [entry({ expires: '2026-10-29' })],
      TODAY
    );

    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]?.expiredEntry).toBe(true);
    expect(formatEvaluation(result)).toContain('allowlist entry expired');
  });

  it('only accepts an entry for the same package and id, ignoring the case of the id', () => {
    const report = { 'body-parser': [advisory()] };

    expect(evaluateAudit(report, [entry({ id: 'ghsa-27r3-jxmh-p828' })], TODAY).failures).toEqual(
      []
    );
    expect(evaluateAudit(report, [entry({ package: 'other' })], TODAY).failures).toHaveLength(1);
  });

  it('reports an entry whose advisory no longer appears as unused, without failing', () => {
    const result = evaluateAudit({}, [entry()], TODAY);

    expect(result.failures).toEqual([]);
    expect(result.unused).toEqual([entry()]);
    expect(formatEvaluation(result)).toContain('remove');
  });

  it('on the recorded real report fails exactly on the high advisories', () => {
    const report = JSON.parse(
      readFileSync(join(import.meta.dirname, 'fixtures/bun-audit.json'), 'utf8')
    ) as AuditReport;

    const result = evaluateAudit(report, [], TODAY);

    expect(result.failures.map((finding) => finding.package).sort()).toEqual([
      'body-parser',
      'multer',
    ]);
    expect(result.notFailing.length).toBeGreaterThan(0);
  });
});

describe('fixedInOf', () => {
  it.each([
    ['>=2.0.0 <2.4.0', '2.4.0'],
    ['<5.0.0', '5.0.0'],
    ['>=1.0.0 <1.2.3 || >=2.0.0 <2.1.0', '2.1.0'],
    ['<=4.3.1', null],
    ['>=3.0.0', null],
    ['*', null],
  ])('derives the fix from %s', (range, expected) => {
    expect(fixedInOf(range)).toBe(expected);
  });
});

describe('validateAllowlist', () => {
  it('accepts a well formed list', () => {
    expect(validateAllowlist([entry()], TODAY)).toEqual([entry()]);
    expect(validateAllowlist([], TODAY)).toEqual([]);
  });

  it.each([
    ['not an array', {}, /must be an array/],
    ['an id that is not a GHSA', [entry({ id: '1243074' })], /GHSA/],
    ['a missing package', [entry({ package: '' })], /package/],
    ['a reason under 20 characters', [entry({ reason: 'too short' })], /reason/],
    ['a date that is not ISO', [entry({ expires: '31/12/2026' })], /expires/],
    ['an expiry more than 180 days ahead', [entry({ expires: '2027-06-01' })], /180 days/],
    ['a duplicated id', [entry(), entry()], /duplicated/],
  ])('rejects %s and names the entry', (_name, raw, message) => {
    expect(() => validateAllowlist(raw, TODAY)).toThrow(AllowlistError);
    expect(() => validateAllowlist(raw, TODAY)).toThrow(message);
  });
});
