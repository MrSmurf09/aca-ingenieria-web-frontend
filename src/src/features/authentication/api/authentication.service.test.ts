import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

import { LocalStorageInfrastructure } from '@shared/lib/infrastructure/local-storage.infrastructure';
import { LocalStorageConst } from '@shared/lib/core/constants/infrastructure/local-storage.const';
import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';
import {
  INVALID_CODE_ERROR,
  INVALID_CREDENTIALS_ERROR,
  INVALID_MFA_CODE_ERROR,
  TOKEN_NOT_PROVIDED_MESSAGE,
} from '../lib/authentication.messages.const';
import { AuthenticationEndPoints } from './authentication.end-points';
import {
  clearKeysRecoveryAuthenticationService,
  getCredentialIdAuthenticationService,
  getEmailAuthenticationService,
  getMyPermissionKeysService,
  getPermissionsAuthenticationService,
  getTokenAuthenticationService,
  getUserRolesAuthenticationService,
  isMaintenanceSessionError,
  loginAuthenticationService,
  logoutAuthenticationService,
  recoveryPasswordAuthenticationService,
  setCredentialIdAuthenticationService,
  setEmailAuthenticationService,
  setRolesAuthenticationService,
  validateCodeAuthenticationService,
  validateEmailAuthenticationService,
  validateSessionService,
  verifyMfaAuthenticationService,
} from './authentication.service';
import { LAST_THEME_KEY } from '@shared/lib/hooks/theme.hooks';
import { env } from '@shared/lib/core/env';

const API_URL = `${env.apiUrl}${env.api}`;
const endpoint = (path: string) => `${API_URL}${path}`;

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.clearAllMocks();
});
afterAll(() => server.close());

// Test-only sample (not a credential), kept once for the secrets scanner's entropy check.
const CHALLENGE_TOKEN = 'opaque-challenge'; // pragma: allowlist secret
const MFA_CHALLENGE = {
  mfaRequired: true,
  challengeToken: CHALLENGE_TOKEN,
  expiresInSeconds: 300,
};

describe('loginAuthenticationService', () => {
  it('stores the token and returns the data when login succeeds', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.LOGIN), () =>
        HttpResponse.json({ token: 'abc123' })
      )
    );

    const result = await loginAuthenticationService({ email: 'a@b.com', password: '1234567890' });

    expect(result).toEqual({ token: 'abc123' });
    expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(
      LocalStorageConst.TOKEN_SESSION,
      'abc123'
    );
  });

  it('throws the backend error when login fails', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.LOGIN), () =>
        HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 })
      )
    );

    await expect(
      loginAuthenticationService({ email: 'a@b.com', password: '1234567890' })
    ).rejects.toMatchObject({ message: 'Invalid credentials' });
  });

  it('throws INVALID_CREDENTIALS_ERROR when the backend answers false', async () => {
    server.use(http.post(endpoint(AuthenticationEndPoints.LOGIN), () => HttpResponse.json(false)));

    await expect(
      loginAuthenticationService({ email: 'a@b.com', password: '1234567890' })
    ).rejects.toThrow(INVALID_CREDENTIALS_ERROR);
    expect(LocalStorageInfrastructure.set).not.toHaveBeenCalled();
  });

  it('returns the second-factor challenge and stores no token (AC1, AC4)', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.LOGIN), () => HttpResponse.json(MFA_CHALLENGE))
    );

    const result = await loginAuthenticationService({ email: 'a@b.com', password: '1234567890' });

    expect(result).toEqual(MFA_CHALLENGE);
    expect(LocalStorageInfrastructure.set).not.toHaveBeenCalled();
  });

  it('throws a default error when the backend responds with no body', async () => {
    server.use(
      http.post(
        endpoint(AuthenticationEndPoints.LOGIN),
        () => new HttpResponse(null, { status: 204 })
      )
    );

    await expect(
      loginAuthenticationService({ email: 'a@b.com', password: '1234567890' })
    ).rejects.toThrow(ErrorApiConst.ERROR_DEFAULT_API.message);
  });

  it('base64-encodes the password into the credential header instead of the body', async () => {
    let receivedHeader: string | null = null;
    let receivedBody: unknown;
    server.use(
      http.post(endpoint(AuthenticationEndPoints.LOGIN), async ({ request }) => {
        receivedHeader = request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER);
        receivedBody = await request.json();
        return HttpResponse.json({ token: 'abc123' });
      })
    );

    await loginAuthenticationService({ email: 'a@b.com', password: '1234567890' });

    expect(receivedHeader).toBe(btoa('1234567890'));
    expect(receivedBody).toEqual({ email: 'a@b.com' });
  });
});

describe('validateEmailAuthenticationService', () => {
  it('returns the credential when the email is validated', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.VALIDATE_EMAIL), () =>
        HttpResponse.json({ credential: 'cred-1' })
      )
    );

    const result = await validateEmailAuthenticationService({ email: 'a@b.com' });

    expect(result).toEqual({ credential: 'cred-1' });
  });

  it('throws the backend error when validation fails', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.VALIDATE_EMAIL), () =>
        HttpResponse.json({ message: 'Email not found' }, { status: 404 })
      )
    );

    await expect(validateEmailAuthenticationService({ email: 'a@b.com' })).rejects.toMatchObject({
      message: 'Email not found',
    });
  });
});

describe('validateCodeAuthenticationService', () => {
  it('sends the credential identifier and returns the recovery session', async () => {
    let receivedIdentifierHeader: string | null = null;
    server.use(
      http.post(endpoint(AuthenticationEndPoints.VALIDATE_CODE), ({ request }) => {
        receivedIdentifierHeader = request.headers.get(HeadersConst.CREDENTIAL_IDENTIFIER_HEADER);
        return HttpResponse.json({ token: 'otp-token', refreshToken: 'refresh-1' });
      })
    );

    const result = await validateCodeAuthenticationService({ code: '123456' }, 'cred-1');

    expect(result).toEqual({ token: 'otp-token', refreshToken: 'refresh-1' });
    expect(receivedIdentifierHeader).toBe('cred-1');
  });

  it('hands back the second-factor challenge of an enrolled account (AC5)', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.VALIDATE_CODE), () =>
        HttpResponse.json(MFA_CHALLENGE)
      )
    );

    await expect(validateCodeAuthenticationService({ code: '123456' }, 'cred-1')).resolves.toEqual(
      MFA_CHALLENGE
    );
    expect(LocalStorageInfrastructure.set).not.toHaveBeenCalled();
  });

  it('throws when the backend answers false for a wrong or expired code', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.VALIDATE_CODE), () => HttpResponse.json(false))
    );

    await expect(validateCodeAuthenticationService({ code: '000000' }, 'cred-1')).rejects.toThrow(
      INVALID_CODE_ERROR
    );
  });

  it('throws the backend error on failure', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.VALIDATE_CODE), () =>
        HttpResponse.json({ message: 'Invalid code' }, { status: 400 })
      )
    );

    await expect(
      validateCodeAuthenticationService({ code: '000000' }, 'cred-1')
    ).rejects.toMatchObject({ message: 'Invalid code' });
  });
});

describe('recoveryPasswordAuthenticationService', () => {
  // Regression: the reset used to send only the credential identifier, so the backend (which takes the
  // account from an amr "otp" access token) answered 401 Unauthorized.
  it('authorizes the reset with the verification-code token and sends the password in a header', async () => {
    let receivedAuthorization: string | null = null;
    let receivedAuthHeader: string | null = null;
    let receivedIdentifierHeader: string | null = null;
    server.use(
      http.post(endpoint(AuthenticationEndPoints.RECOVERY_PASSWORD), ({ request }) => {
        receivedAuthorization = request.headers.get('Authorization');
        receivedAuthHeader = request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER);
        receivedIdentifierHeader = request.headers.get(HeadersConst.CREDENTIAL_IDENTIFIER_HEADER);
        return HttpResponse.json(true);
      })
    );

    const result = await recoveryPasswordAuthenticationService({
      password: 'newPassword123', // pragma: allowlist secret
      recoveryToken: 'otp-token',
    });

    expect(result).toBe(true);
    expect(receivedAuthorization).toBe('Bearer otp-token');
    expect(receivedAuthHeader).toBe(btoa('newPassword123'));
    expect(receivedIdentifierHeader).toBeNull();
  });

  it('keeps the recovery token even when a stored session token exists', async () => {
    vi.mocked(LocalStorageInfrastructure.get).mockImplementation((key) =>
      key === LocalStorageConst.TOKEN_SESSION ? 'stored-session-token' : null
    );
    let receivedAuthorization: string | null = null;
    server.use(
      http.post(endpoint(AuthenticationEndPoints.RECOVERY_PASSWORD), ({ request }) => {
        receivedAuthorization = request.headers.get('Authorization');
        return HttpResponse.json(true);
      })
    );

    await recoveryPasswordAuthenticationService({
      password: 'newPassword123', // pragma: allowlist secret
      recoveryToken: 'otp-token',
    });

    expect(receivedAuthorization).toBe('Bearer otp-token');
    vi.mocked(LocalStorageInfrastructure.get).mockReset();
  });

  it('throws the backend error on failure without trying a session refresh', async () => {
    // A stored refresh token would normally trigger the refresh-and-retry interceptor on a 401.
    vi.mocked(LocalStorageInfrastructure.get).mockImplementation((key) =>
      key === LocalStorageConst.REFRESH_TOKEN ? 'refresh-1' : null
    );
    let refreshCalls = 0;
    server.use(
      http.post(endpoint(AuthenticationEndPoints.RECOVERY_PASSWORD), () =>
        HttpResponse.json({ message: 'Recovery required' }, { status: 401 })
      ),
      http.post(endpoint(AuthenticationEndPoints.REFRESH), () => {
        refreshCalls += 1;
        return HttpResponse.json({ token: 'x', refreshToken: 'y' });
      })
    );

    await expect(
      recoveryPasswordAuthenticationService({
        password: 'newPassword123', // pragma: allowlist secret
        recoveryToken: 'expired',
      })
    ).rejects.toMatchObject({ message: 'Recovery required' });
    expect(refreshCalls).toBe(0);
    vi.mocked(LocalStorageInfrastructure.get).mockReset();
  });
});

describe('validateSessionService', () => {
  it('resolves true when the session is valid', async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.VALIDATE_TOKEN_SESSION), () =>
        HttpResponse.json({ status: true })
      )
    );

    await expect(validateSessionService()).resolves.toBe(true);
  });

  it('throws the backend error when the session is invalid', async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.VALIDATE_TOKEN_SESSION), () =>
        HttpResponse.json({ message: 'Expired' }, { status: 401 })
      )
    );

    await expect(validateSessionService()).rejects.toMatchObject({ message: 'Expired' });
  });

  it('flags the maintenance 503 so the caller keeps the session', async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.VALIDATE_TOKEN_SESSION), () =>
        HttpResponse.json(
          { statusCode: 503, errorCode: 'MAINTENANCE-001', message: 'Under maintenance.' },
          { status: 503 }
        )
      )
    );

    const error = await validateSessionService().catch((caught: unknown) => caught);

    expect(isMaintenanceSessionError(error)).toBe(true);
  });

  // Any other failed check ends the session, as before the maintenance mode existed.
  it.each([
    ['a 401', () => HttpResponse.json({ message: 'Expired' }, { status: 401 })],
    ['a 502 from the proxy', () => HttpResponse.text('Bad Gateway', { status: 502 })],
    ['a 503 that is not the maintenance', () => HttpResponse.text('x', { status: 503 })],
    ['no response at all', () => HttpResponse.error()],
  ])('does not flag %s as the maintenance', async (_name, resolver) => {
    server.use(http.get(endpoint(AuthenticationEndPoints.VALIDATE_TOKEN_SESSION), resolver));

    const error = await validateSessionService().catch((caught: unknown) => caught);

    expect(error).toBeDefined();
    expect(isMaintenanceSessionError(error)).toBe(false);
  });

  describe('when the access token has expired', () => {
    const useStoredTokens = () =>
      vi.mocked(LocalStorageInfrastructure.get).mockImplementation((key) => {
        if (key === LocalStorageConst.TOKEN_SESSION) return 'expired-access';
        if (key === LocalStorageConst.REFRESH_TOKEN) return 'refresh-1';
        return null;
      });
    const expiredAccessToken = () =>
      http.get(endpoint(AuthenticationEndPoints.VALIDATE_TOKEN_SESSION), ({ request }) =>
        request.headers.get('Authorization') === 'Bearer expired-access'
          ? HttpResponse.json({ message: 'Expired' }, { status: 401 })
          : HttpResponse.json({ status: true })
      );

    afterEach(() => vi.mocked(LocalStorageInfrastructure.get).mockReset());

    it('keeps the stored tokens when the refresh is refused because of the maintenance', async () => {
      useStoredTokens();
      server.use(
        expiredAccessToken(),
        http.post(endpoint(AuthenticationEndPoints.REFRESH), () =>
          HttpResponse.json(
            { statusCode: 503, errorCode: 'MAINTENANCE-001', message: 'Under maintenance.' },
            { status: 503 }
          )
        )
      );

      const error = await validateSessionService().catch((caught: unknown) => caught);

      expect(isMaintenanceSessionError(error)).toBe(true);
      expect(LocalStorageInfrastructure.remove).not.toHaveBeenCalled();
    });

    it.each([
      [
        'refuses the refresh token',
        () => HttpResponse.json({ message: 'Invalid' }, { status: 401 }),
      ],
      ['answers 502', () => HttpResponse.text('Bad Gateway', { status: 502 })],
      ['gives no response', () => HttpResponse.error()],
    ])('clears the session when the backend %s', async (_name, resolver) => {
      useStoredTokens();
      server.use(
        expiredAccessToken(),
        http.post(endpoint(AuthenticationEndPoints.REFRESH), resolver)
      );

      const error = await validateSessionService().catch((caught: unknown) => caught);

      expect(isMaintenanceSessionError(error)).toBe(false);
      expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(
        LocalStorageConst.TOKEN_SESSION
      );
      expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(
        LocalStorageConst.REFRESH_TOKEN
      );
    });

    it('clears the session when there is no refresh token to try', async () => {
      vi.mocked(LocalStorageInfrastructure.get).mockImplementation((key) =>
        key === LocalStorageConst.TOKEN_SESSION ? 'expired-access' : null
      );
      server.use(expiredAccessToken());

      const error = await validateSessionService().catch((caught: unknown) => caught);

      expect(isMaintenanceSessionError(error)).toBe(false);
      expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(
        LocalStorageConst.TOKEN_SESSION
      );
    });

    it('retries with the new token when the refresh works', async () => {
      useStoredTokens();
      server.use(
        expiredAccessToken(),
        http.post(endpoint(AuthenticationEndPoints.REFRESH), () =>
          HttpResponse.json({ token: 'new-access', refreshToken: 'refresh-2' })
        )
      );

      await expect(validateSessionService()).resolves.toBe(true);
      expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(
        LocalStorageConst.REFRESH_TOKEN,
        'refresh-2'
      );
    });
  });
});

describe('logoutAuthenticationService', () => {
  it('clears the stored keys and resolves true when a token is provided', async () => {
    await expect(logoutAuthenticationService('token-1')).resolves.toBe(true);
    expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(LocalStorageConst.TOKEN_SESSION);
    expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(LocalStorageConst.ROL_USER);
  });

  it('forgets the remembered theme but keeps the per-account theme keys', async () => {
    await logoutAuthenticationService('token-1');

    expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(LAST_THEME_KEY);
    expect(LocalStorageInfrastructure.remove).not.toHaveBeenCalledWith(
      expect.stringMatching(/^theme:/)
    );
  });

  it('throws when no token is provided', async () => {
    await expect(logoutAuthenticationService('')).rejects.toThrow(TOKEN_NOT_PROVIDED_MESSAGE);
  });
});

describe('getMyPermissionKeysService', () => {
  it("returns the caller's effective permission keys", async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.MY_PERMISSIONS), () =>
        HttpResponse.json({ permissionKeys: ['HOME.VIEW', 'PERMISSIONS_ADMINISTRATION.MANAGE'] })
      )
    );

    expect(await getMyPermissionKeysService()).toEqual([
      'HOME.VIEW',
      'PERMISSIONS_ADMINISTRATION.MANAGE',
    ]);
  });

  it('throws when the backend answers with an error', async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.MY_PERMISSIONS), () =>
        HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
      )
    );

    await expect(getMyPermissionKeysService()).rejects.toBeDefined();
  });
});

describe('getPermissionsAuthenticationService', () => {
  it('filters the workspace tree by the effective permission keys and maps it to PermissionModule', async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.WORKSPACE_TREE), () =>
        HttpResponse.json([
          {
            id: 1,
            key: 'HOME',
            label: 'Home',
            route: '/home',
            icon: null,
            group: 0,
            children: [],
          },
          {
            id: 2,
            key: 'USERS_ADMINISTRATION',
            label: 'Users',
            route: '/admin/users',
            icon: null,
            group: 1,
            children: [],
          },
        ])
      ),
      http.get(endpoint(AuthenticationEndPoints.MY_PERMISSIONS), () =>
        HttpResponse.json({ permissionKeys: ['HOME.VIEW'] })
      )
    );

    const permissions = await getPermissionsAuthenticationService();

    expect(permissions).toHaveLength(1);
    expect(permissions[0]).toMatchObject({ workspaceKey: 'HOME', route: '/home', label: 'Home' });
  });

  it('throws the backend error when the workspace tree call fails', async () => {
    server.use(
      http.get(endpoint(AuthenticationEndPoints.WORKSPACE_TREE), () =>
        HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
      )
    );

    await expect(getPermissionsAuthenticationService()).rejects.toMatchObject({
      message: 'Unauthorized',
    });
  });
});

describe('getUserRolesAuthenticationService', () => {
  it('reads the persisted role tree back from localStorage', () => {
    vi.mocked(LocalStorageInfrastructure.get).mockReturnValue([
      {
        id: 1,
        workspaceKey: 'HOME',
        key: 1,
        label: 'Home',
        route: '/home',
        icon: 'icon_reports',
      },
    ]);

    const roles = getUserRolesAuthenticationService();

    expect(roles).toHaveLength(1);
    expect(LocalStorageInfrastructure.get).toHaveBeenCalledWith(LocalStorageConst.ROL_USER, true);
  });

  it('returns an empty array when nothing is persisted yet', () => {
    vi.mocked(LocalStorageInfrastructure.get).mockReturnValue(null);

    expect(getUserRolesAuthenticationService()).toEqual([]);
  });
});

describe('localStorage-backed getters/setters', () => {
  it('getTokenAuthenticationService reads the token key', () => {
    vi.mocked(LocalStorageInfrastructure.get).mockReturnValue('stored-token');

    expect(getTokenAuthenticationService()).toBe('stored-token');
    expect(LocalStorageInfrastructure.get).toHaveBeenCalledWith(
      LocalStorageConst.TOKEN_SESSION,
      true
    );
  });

  it('setRolesAuthenticationService writes to the roles key', () => {
    setRolesAuthenticationService([]);
    expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(LocalStorageConst.ROL_USER, []);
  });

  it('setCredentialIdAuthenticationService / getCredentialIdAuthenticationService round-trip the credential key', () => {
    setCredentialIdAuthenticationService('cred-1');
    expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(
      LocalStorageConst.CREDENTIAL,
      'cred-1'
    );

    vi.mocked(LocalStorageInfrastructure.get).mockReturnValue('cred-1');
    expect(getCredentialIdAuthenticationService()).toBe('cred-1');
  });

  it('setEmailAuthenticationService / getEmailAuthenticationService round-trip the email key', () => {
    setEmailAuthenticationService('a@b.com');
    expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(LocalStorageConst.EMAIL, 'a@b.com');

    vi.mocked(LocalStorageInfrastructure.get).mockReturnValue('a@b.com');
    expect(getEmailAuthenticationService()).toBe('a@b.com');
  });

  it('clearKeysRecoveryAuthenticationService removes the credential and email keys', () => {
    clearKeysRecoveryAuthenticationService();
    expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(LocalStorageConst.CREDENTIAL);
    expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(LocalStorageConst.EMAIL);
  });
});

describe('verifyMfaAuthenticationService', () => {
  const SESSION = { token: 'access-1', refreshToken: 'refresh-1' };

  it('trades the challenge and the code for a session and stores the tokens (AC1)', async () => {
    server.use(http.post(endpoint(AuthenticationEndPoints.MFA), () => HttpResponse.json(SESSION)));

    const result = await verifyMfaAuthenticationService({
      challengeToken: CHALLENGE_TOKEN,
      code: '123456',
    });

    expect(result).toEqual(SESSION);
    expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(
      LocalStorageConst.TOKEN_SESSION,
      'access-1'
    );
    expect(LocalStorageInfrastructure.set).toHaveBeenCalledWith(
      LocalStorageConst.REFRESH_TOKEN,
      'refresh-1'
    );
  });

  it('sends the challenge and the code in the body and no Idempotency-Key', async () => {
    let receivedBody: unknown;
    let receivedKey: string | null = 'unset';
    server.use(
      http.post(endpoint(AuthenticationEndPoints.MFA), async ({ request }) => {
        receivedBody = await request.json();
        receivedKey = request.headers.get('Idempotency-Key');
        return HttpResponse.json(SESSION);
      })
    );

    await verifyMfaAuthenticationService({
      challengeToken: CHALLENGE_TOKEN,
      code: 'ABCDE-ABCDE',
    });

    expect(receivedBody).toEqual({ challengeToken: CHALLENGE_TOKEN, code: 'ABCDE-ABCDE' });
    expect(receivedKey).toBeNull();
  });

  it('throws INVALID_MFA_CODE_ERROR and stores nothing when the backend answers false (AC1)', async () => {
    server.use(http.post(endpoint(AuthenticationEndPoints.MFA), () => HttpResponse.json(false)));

    await expect(
      verifyMfaAuthenticationService({ challengeToken: CHALLENGE_TOKEN, code: '000000' })
    ).rejects.toThrow(INVALID_MFA_CODE_ERROR);
    expect(LocalStorageInfrastructure.set).not.toHaveBeenCalled();
  });

  it('throws the backend error, with its status, when the challenge is gone (AC3)', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.MFA), () =>
        HttpResponse.json({ message: 'Expired', errorCode: 'AUTH-005' }, { status: 401 })
      )
    );

    await expect(
      verifyMfaAuthenticationService({ challengeToken: CHALLENGE_TOKEN, code: '123456' })
    ).rejects.toMatchObject({ status: 401, code: 'AUTH-005' });
    expect(LocalStorageInfrastructure.set).not.toHaveBeenCalled();
  });

  it('keeps the throttle status so the page can say "too many attempts"', async () => {
    server.use(
      http.post(endpoint(AuthenticationEndPoints.MFA), () =>
        HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
      )
    );

    await expect(
      verifyMfaAuthenticationService({ challengeToken: CHALLENGE_TOKEN, code: '123456' })
    ).rejects.toMatchObject({ status: 429 });
  });

  it('does not store the session of a recovery, which only authorizes the password reset', async () => {
    server.use(http.post(endpoint(AuthenticationEndPoints.MFA), () => HttpResponse.json(SESSION)));

    const result = await verifyMfaAuthenticationService(
      { challengeToken: CHALLENGE_TOKEN, code: '123456' },
      { persistSession: false }
    );

    expect(result).toEqual(SESSION);
    expect(LocalStorageInfrastructure.set).not.toHaveBeenCalled();
  });
});
