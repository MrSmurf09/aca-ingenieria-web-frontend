// Libraries
import * as Sentry from '@sentry/react';

// Env
import { env } from '@shared/lib/core/env';
import type { Env } from '@shared/lib/core/env';

// Pure so the tests can check it. Browser tracing is what reports Web Vitals (LCP, INP, CLS); a rate of 0 does not
// register it at all. Replay stays off: it would record what users see.
export function buildSentryOptions(settings: Env): Sentry.BrowserOptions {
  return {
    dsn: settings.sentryDsn,
    environment: settings.mode,
    enabled: Boolean(settings.sentryDsn),
    tracesSampleRate: settings.sentryTracesSampleRate,
    integrations: settings.sentryTracesSampleRate > 0 ? [Sentry.browserTracingIntegration()] : [],
  };
}

export function initSentry() {
  Sentry.init(buildSentryOptions(env));
}
