import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));

import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';
import { env } from '@shared/lib/core/env';
import { WRONG_PASSWORD_ERROR } from '../lib/two-step-verification.messages.const';
import { TwoStepVerificationEndPoints } from './two-step-verification.end-points';
import {
  confirmMfaService,
  disableMfaService,
  getMfaStatusService,
  regenerateRecoveryCodesService,
  startMfaSetupService,
} from './two-step-verification.service';

// Test-only samples (not credentials), kept once for the secrets scanner's entropy check.
const PASSWORD = 'Password2026*'; // pragma: allowlist secret
const SECRET = 'test secret'; // pragma: allowlist secret
const KEY = '5b0f6c52-9a6a-4d2e-9d57-2d0a3a8f0b11'; // pragma: allowlist secret

const endpoint = (path: string) => `${env.apiUrl}${env.api}${path}`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('getMfaStatusService', () => {
  it('returns the status', async () => {
    server.use(
      http.get(endpoint(TwoStepVerificationEndPoints.STATUS), () =>
        HttpResponse.json({ enabled: true, recoveryCodesRemaining: 7 })
      )
    );

    await expect(getMfaStatusService()).resolves.toEqual({
      enabled: true,
      recoveryCodesRemaining: 7,
    });
  });

  it('returns null when the backend has the feature off (404, AC8)', async () => {
    server.use(
      http.get(endpoint(TwoStepVerificationEndPoints.STATUS), () =>
        HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 })
      )
    );

    await expect(getMfaStatusService()).resolves.toBeNull();
  });

  it('throws any other failure', async () => {
    server.use(
      http.get(endpoint(TwoStepVerificationEndPoints.STATUS), () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 })
      )
    );

    await expect(getMfaStatusService()).rejects.toMatchObject({ status: 500 });
  });
});

describe('startMfaSetupService', () => {
  it('sends the password base64 in the credential header, the Idempotency-Key and no body, and returns the secret and the URI (AC2)', async () => {
    let received: { credential: string | null; key: string | null; body: string } | undefined;
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.SETUP), async ({ request }) => {
        received = {
          credential: request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER),
          key: request.headers.get('Idempotency-Key'),
          body: await request.text(),
        };
        return HttpResponse.json({ secret: SECRET, otpauthUri: 'otpauth://totp/x' });
      })
    );

    await expect(startMfaSetupService(PASSWORD, KEY)).resolves.toEqual({
      secret: SECRET,
      otpauthUri: 'otpauth://totp/x',
    });
    expect(received).toEqual({ credential: btoa(PASSWORD), key: KEY, body: '' });
  });

  it('throws a wrong password (400 AUTH-008) with its catalog code', async () => {
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.SETUP), () =>
        HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
      )
    );

    await expect(startMfaSetupService(PASSWORD, KEY)).rejects.toMatchObject({
      status: 400,
      code: 'AUTH-008',
    });
  });

  it('keeps the status of a throttle or lockout (429)', async () => {
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.SETUP), () =>
        HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
      )
    );

    await expect(startMfaSetupService(PASSWORD, KEY)).rejects.toMatchObject({ status: 429 });
  });

  it('hands back null secrets of an idempotent replay instead of failing', async () => {
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.SETUP), () =>
        HttpResponse.json({ secret: null, otpauthUri: null })
      )
    );

    await expect(startMfaSetupService(PASSWORD, KEY)).resolves.toEqual({
      secret: null,
      otpauthUri: null,
    });
  });

  it('throws the backend error when the second factor is already on', async () => {
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.SETUP), () =>
        HttpResponse.json({ message: 'Already', errorCode: 'AUTH-006' }, { status: 409 })
      )
    );

    await expect(startMfaSetupService(PASSWORD, KEY)).rejects.toMatchObject({
      status: 409,
      code: 'AUTH-006',
    });
  });
});

describe('confirmMfaService', () => {
  it('sends the code and the Idempotency-Key and returns the recovery codes', async () => {
    let received: { body: unknown; key: string | null } | undefined;
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.CONFIRM), async ({ request }) => {
        received = { body: await request.json(), key: request.headers.get('Idempotency-Key') };
        return HttpResponse.json({ recoveryCodes: ['AAAAA-BBBBB', 'CCCCC-DDDDD'] });
      })
    );

    await expect(confirmMfaService({ code: '123456' }, KEY)).resolves.toEqual({
      recoveryCodes: ['AAAAA-BBBBB', 'CCCCC-DDDDD'],
    });
    expect(received).toEqual({ body: { code: '123456' }, key: KEY });
  });

  it('throws the backend error for a wrong code, with its catalog code', async () => {
    server.use(
      http.post(endpoint(TwoStepVerificationEndPoints.CONFIRM), () =>
        HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
      )
    );

    await expect(confirmMfaService({ code: '000000' }, KEY)).rejects.toMatchObject({
      status: 400,
      code: 'AUTH-008',
    });
  });
});

describe.each([
  ['disableMfaService', disableMfaService, TwoStepVerificationEndPoints.DISABLE, true],
  [
    'regenerateRecoveryCodesService',
    regenerateRecoveryCodesService,
    TwoStepVerificationEndPoints.RECOVERY_CODES,
    { recoveryCodes: ['AAAAA-BBBBB'] },
  ],
])('%s', (_name, service, path, answer) => {
  it('sends the password base64 in the credential header, the code in the body and the Idempotency-Key (AC7)', async () => {
    let received: { body: unknown; credential: string | null; key: string | null } | undefined;
    server.use(
      http.post(endpoint(path), async ({ request }) => {
        received = {
          body: await request.json(),
          credential: request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER),
          key: request.headers.get('Idempotency-Key'),
        };
        return HttpResponse.json(answer);
      })
    );

    await expect(service({ password: PASSWORD, code: '123456' }, KEY)).resolves.toEqual(answer);
    expect(received).toEqual({ body: { code: '123456' }, credential: btoa(PASSWORD), key: KEY });
  });

  it('turns a `false` answer into WRONG_PASSWORD_ERROR', async () => {
    server.use(http.post(endpoint(path), () => HttpResponse.json(false)));

    await expect(service({ password: PASSWORD, code: '123456' }, KEY)).rejects.toThrow(
      WRONG_PASSWORD_ERROR
    );
  });

  it('keeps the status of the throttle and the lockout (AC7)', async () => {
    server.use(
      http.post(endpoint(path), () =>
        HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
      )
    );

    await expect(service({ password: PASSWORD, code: '123456' }, KEY)).rejects.toMatchObject({
      status: 429,
    });
  });
});
