// Libraries
import * as Sentry from '@sentry/react';

// Env
import { env } from '@shared/lib/core/env';

export function logError(error: unknown, context?: Record<string, unknown>) {
  if (env.isDev) {
    console.error(error, context);
  }
  Sentry.captureException(error, { ...(context !== undefined && { extra: context }) });
}
