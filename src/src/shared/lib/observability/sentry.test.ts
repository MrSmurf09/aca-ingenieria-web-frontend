import { describe, expect, it } from 'vitest';

import type { Env } from '@shared/lib/core/env';

import { buildSentryOptions } from './sentry';

const baseEnv: Env = {
  apiUrl: 'https://api.example.com',
  api: '/api/v1',
  sentryDsn: 'https://key@o0.ingest.sentry.io/1',
  sentryTracesSampleRate: 0.1,
  mode: 'production',
  isDev: false,
};

const integrationNames = (options: ReturnType<typeof buildSentryOptions>): string[] =>
  (Array.isArray(options.integrations) ? options.integrations : []).map(
    (integration) => integration.name
  );

describe('buildSentryOptions', () => {
  it('registers browser tracing with the sample rate of the environment (AC8)', () => {
    const options = buildSentryOptions(baseEnv);

    expect(options.tracesSampleRate).toBe(0.1);
    expect(integrationNames(options)).toContain('BrowserTracing');
    expect(options.enabled).toBe(true);
  });

  it('does not register tracing when the rate is 0 (AC8)', () => {
    const options = buildSentryOptions({ ...baseEnv, sentryTracesSampleRate: 0 });

    expect(options.tracesSampleRate).toBe(0);
    expect(integrationNames(options)).not.toContain('BrowserTracing');
  });

  it('stays disabled without a DSN', () => {
    expect(buildSentryOptions({ ...baseEnv, sentryDsn: undefined }).enabled).toBe(false);
  });

  it('reports the build mode as the Sentry environment and never records sessions', () => {
    const options = buildSentryOptions({ ...baseEnv, mode: 'staging' });

    expect(options.environment).toBe('staging');
    expect(integrationNames(options)).not.toContain('Replay');
  });
});
