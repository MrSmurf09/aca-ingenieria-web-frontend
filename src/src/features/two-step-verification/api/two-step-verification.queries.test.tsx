// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';

import { env } from '@shared/lib/core/env';
import { apiServer } from '../../../test/api-handlers';
import { TwoStepVerificationEndPoints } from './two-step-verification.end-points';
import { useMfaStatusQuery } from './two-step-verification.queries';

const STATUS_URL = `${env.apiUrl}${env.api}${TwoStepVerificationEndPoints.STATUS}`;

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useMfaStatusQuery', () => {
  it('answers the status when the feature is on', async () => {
    apiServer.use(
      http.get(STATUS_URL, () => HttpResponse.json({ enabled: false, recoveryCodesRemaining: 0 }))
    );

    const { result } = renderHook(() => useMfaStatusQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ enabled: false, recoveryCodesRemaining: 0 });
  });

  it('answers null, with no error and no retry, when the backend has the feature off (AC8)', async () => {
    let calls = 0;
    apiServer.use(
      http.get(STATUS_URL, () => {
        calls += 1;
        return HttpResponse.json({ statusCode: 404 }, { status: 404 });
      })
    );

    const { result } = renderHook(() => useMfaStatusQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
    expect(result.current.isError).toBe(false);
    expect(calls).toBe(1);
  });
});
