import { describe, expect, it } from 'vitest';

import { EnvError, parseEnv } from './env';

const valid = { VITE_API_URL: 'https://api.example.com', VITE_API: '/api/v1', MODE: 'production' };

const problemsOf = (source: Record<string, unknown>): string[] => {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof EnvError) return error.problems;
    throw error;
  }
  return [];
};

describe('parseEnv', () => {
  it('returns the typed values of a valid environment', () => {
    expect(
      parseEnv({ ...valid, VITE_SENTRY_DSN: 'https://key@o0.ingest.sentry.io/1' })
    ).toMatchObject({
      apiUrl: 'https://api.example.com',
      api: '/api/v1',
      sentryDsn: 'https://key@o0.ingest.sentry.io/1',
      mode: 'production',
    });
  });

  it('names a missing VITE_API_URL (AC3)', () => {
    expect(problemsOf({ VITE_API: '/api/v1' })).toEqual([expect.stringContaining('VITE_API_URL')]);
    expect(problemsOf({ VITE_API_URL: '' })).toEqual([expect.stringContaining('VITE_API_URL')]);
  });

  it('rejects a VITE_API_URL that is not an absolute URL (AC3)', () => {
    expect(problemsOf({ ...valid, VITE_API_URL: 'localhost:3002' })).toEqual([
      expect.stringContaining('VITE_API_URL'),
    ]);
    expect(problemsOf({ ...valid, VITE_API_URL: '/api' })).toEqual([
      expect.stringContaining('VITE_API_URL'),
    ]);
  });

  it('accepts the URLs of local development: localhost, an IP and a single-label container host', () => {
    for (const url of ['http://localhost:3002', 'http://127.0.0.1:3002', 'http://api:3002']) {
      expect(problemsOf({ ...valid, VITE_API_URL: url })).toEqual([]);
    }
  });

  it('only accepts http and https URLs', () => {
    expect(problemsOf({ ...valid, VITE_API_URL: 'ftp://files.example.com' })).toEqual([
      expect.stringContaining('VITE_API_URL'),
    ]);
  });

  it('lists every problem at once, not only the first (AC3)', () => {
    const problems = problemsOf({
      VITE_API_URL: 'nope',
      VITE_SENTRY_DSN: 'nope',
      VITE_SENTRY_TRACES_SAMPLE_RATE: '2',
    });

    expect(problems).toHaveLength(3);
    expect(problems.join(' ')).toContain('VITE_SENTRY_DSN');
    expect(problems.join(' ')).toContain('VITE_SENTRY_TRACES_SAMPLE_RATE');
  });

  it('accepts the optional variables absent or empty (AC3)', () => {
    const env = parseEnv({ ...valid, VITE_SENTRY_DSN: '', VITE_SENTRY_TRACES_SAMPLE_RATE: '' });

    expect(env.sentryDsn).toBeUndefined();
    expect(env.sentryTracesSampleRate).toBe(0.1);
  });

  it('defaults the API path when it is empty', () => {
    expect(parseEnv({ VITE_API_URL: 'https://api.example.com', VITE_API: '' }).api).toBe('/api/v1');
  });

  it('samples traces at 0.1 in production, 0 elsewhere, and honors an explicit rate', () => {
    expect(parseEnv({ ...valid, MODE: 'production' }).sentryTracesSampleRate).toBe(0.1);
    expect(parseEnv({ ...valid, MODE: 'development' }).sentryTracesSampleRate).toBe(0);
    expect(
      parseEnv({ ...valid, MODE: 'development', VITE_SENTRY_TRACES_SAMPLE_RATE: '0.5' })
        .sentryTracesSampleRate
    ).toBe(0.5);
    expect(parseEnv({ ...valid, VITE_SENTRY_TRACES_SAMPLE_RATE: '0' }).sentryTracesSampleRate).toBe(
      0
    );
  });

  it('never puts a value in the problems, only variable names', () => {
    expect(problemsOf({ VITE_API_URL: 'secret-looking-value' }).join(' ')).not.toContain(
      'secret-looking-value'
    );
  });
});
