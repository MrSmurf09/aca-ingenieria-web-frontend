import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// The HTTP layer reads the token from localStorage, which doesn't exist under `environment: 'node'`.
vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));

import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';
import { WRONG_CURRENT_PASSWORD_ERROR } from '../lib/settings-profile.messages.const';
import { SettingsProfileEndPoints } from './settings-profile.end-points';
import {
  changeMyPasswordService,
  getMyProfileService,
  updateMyProfileService,
} from './settings-profile.service';
import { env } from '@shared/lib/core/env';

// Test-only sample passwords (not credentials). Kept in one place so the secrets scanner's entropy check
// (checkov CKV_SECRET_6) sees each literal once, on a line marked as an allowed sample.
const CURRENT_PASSWORD = 'Old-Pass-1234'; // pragma: allowlist secret
const NEW_PASSWORD = 'New-Pass-5678'; // pragma: allowlist secret

const API_URL = `${env.apiUrl}${env.api}`;
const endpoint = (path: string) => `${API_URL}${path}`;

const myProfile = {
  id: 7,
  name: 'Ada Lovelace',
  nickName: 'ada',
  email: 'ada@example.com',
  isState: true,
  roleKey: 'member',
  roleLabel: 'Member',
};

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('getMyProfileService', () => {
  it('returns the profile of the caller', async () => {
    server.use(
      http.get(endpoint(SettingsProfileEndPoints.MY_PROFILE), () => HttpResponse.json(myProfile))
    );

    await expect(getMyProfileService()).resolves.toEqual(myProfile);
  });

  it('throws when the backend fails', async () => {
    server.use(
      http.get(endpoint(SettingsProfileEndPoints.MY_PROFILE), () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 })
      )
    );

    await expect(getMyProfileService()).rejects.toBeDefined();
  });
});

describe('updateMyProfileService', () => {
  it('sends only the basic data in the body and never a credential header', async () => {
    let receivedBody: unknown;
    let receivedCredential: string | null = 'unset';
    server.use(
      http.put(endpoint(SettingsProfileEndPoints.UPDATE_MY_PROFILE), async ({ request }) => {
        receivedBody = await request.json();
        receivedCredential = request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER);
        return HttpResponse.json(true);
      })
    );

    await expect(updateMyProfileService({ name: 'Ada' })).resolves.toBe(true);
    expect(receivedBody).toEqual({ name: 'Ada' });
    expect(receivedCredential).toBeNull();
  });
});

describe('changeMyPasswordService', () => {
  it('sends the current and the new password base64-encoded in their headers', async () => {
    let before: string | null = null;
    let after: string | null = null;
    server.use(
      http.post(endpoint(SettingsProfileEndPoints.CHANGE_MY_PASSWORD), ({ request }) => {
        before = request.headers.get(HeadersConst.CREDENTIAL_BEFORE_AUTH_HEADER);
        after = request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER);
        return HttpResponse.json(true);
      })
    );

    await expect(
      changeMyPasswordService({ currentPassword: CURRENT_PASSWORD, newPassword: NEW_PASSWORD })
    ).resolves.toBe(true);
    expect(before).toBe(btoa(CURRENT_PASSWORD));
    expect(after).toBe(btoa(NEW_PASSWORD));
  });

  it('turns the backend `false` (wrong current password) into a dedicated error', async () => {
    server.use(
      http.post(endpoint(SettingsProfileEndPoints.CHANGE_MY_PASSWORD), () =>
        HttpResponse.json(false)
      )
    );

    await expect(
      changeMyPasswordService({ currentPassword: 'wrong', newPassword: NEW_PASSWORD })
    ).rejects.toThrow(WRONG_CURRENT_PASSWORD_ERROR);
  });
});
