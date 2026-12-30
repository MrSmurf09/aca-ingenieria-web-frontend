// Constants
import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';
import { LocalStorageConst } from '@shared/lib/core/constants/infrastructure/local-storage.const';
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { AuthenticationEndPoints } from './authentication.end-points';

// Messages
import {
  INVALID_CODE_ERROR,
  INVALID_CREDENTIALS_ERROR,
  INVALID_MFA_CODE_ERROR,
  TOKEN_NOT_PROVIDED_MESSAGE,
} from '../lib/authentication.messages.const';

// Utils
import { buildPermissionTree, isMfaRequired } from '../lib/authentication.util';

// Infrastructures
import { MaintenanceConst } from '@shared/lib/core/constants/infrastructure/maintenance.const';
import { ErrorExternalAppModel } from '@shared/lib/models/aggregates/error-external-app.model';
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';
import { LocalStorageInfrastructure } from '@shared/lib/infrastructure/local-storage.infrastructure';

// Hooks
import { forgetLastTheme } from '@shared/lib/hooks/theme.hooks';

// Types
import type {
  LoginDto,
  ValidateEmailDto,
  ValidateCodeDto,
  RecoveryPasswordDto,
  ActivateAccountDto,
  ActivatedAccountDto,
  LoginApiResponseDto,
  LoginResponseDto,
  MfaRequiredResponseDto,
  VerificationCodeResponseDto,
  VerifyMfaApiResponseDto,
  VerifyMfaDto,
  ValidateSessionResponseDto,
  RefreshResponseDto,
  PermissionModule,
  ValidateEmailDtoResponse,
  WorkspaceTreeItem,
  MyPermissionsResponseDto,
} from '../types';

/**
 * Begin Block API Services
 **/
// A wrong email or password comes back as `false`, not as an error status: it becomes INVALID_CREDENTIALS_ERROR
// so the page can translate it instead of showing the generic failure. An account with a second factor gets the
// challenge instead of a session: nothing is stored until POST /authentication/mfa succeeds.
export async function loginAuthenticationService(
  body: LoginDto
): Promise<LoginResponseDto | MfaRequiredResponseDto> {
  const { email, password } = body;
  const passwordEncoded = btoa(password);

  const { data, error } = await HttpInfrastructure.post<LoginApiResponseDto>({
    url: AuthenticationEndPoints.LOGIN,
    body: { email },
    headers: { [HeadersConst.CREDENTIAL_AUTH_HEADER]: passwordEncoded },
  });

  if (isMfaRequired(data)) return data;
  if (data) {
    setTokenService(data.token);
    setRefreshTokenService(data.refreshToken);
    return data;
  }
  if (data === false) throw new Error(INVALID_CREDENTIALS_ERROR);

  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Second step of a sign-in: trades the challenge from login (or from the verification code) and an app or recovery code
// for the session. Not idempotent on purpose (the answer holds a token pair), so no Idempotency-Key. A wrong code is
// `false` (the backend counts it toward the lockout); an expired or used-up challenge is a 401 the page turns into
// "log in again". The password recovery passes `persistSession: false`: its session only authorizes the password reset
// and must not start a login.
export async function verifyMfaAuthenticationService(
  body: VerifyMfaDto,
  options: { persistSession?: boolean } = {}
): Promise<LoginResponseDto> {
  const { persistSession = true } = options;
  const { data, error } = await HttpInfrastructure.post<VerifyMfaApiResponseDto>({
    url: AuthenticationEndPoints.MFA,
    body,
  });

  if (data) {
    if (persistSession) {
      setTokenService(data.token);
      setRefreshTokenService(data.refreshToken);
    }
    return data;
  }
  if (data === false) throw new Error(INVALID_MFA_CODE_ERROR);

  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Access tokens expire in 15 minutes max (backend AGENTS.md) — ExternalApiInfrastructure's response
// interceptor calls this on a 401 to get a new token pair and retry the original request
// transparently, so this is not meant to be called directly from UI code.
export async function refreshTokenService(refreshToken: string) {
  const { data, error } = await HttpInfrastructure.post<RefreshResponseDto>({
    url: AuthenticationEndPoints.REFRESH,
    body: { refreshToken },
  });

  if (data) {
    setTokenService(data.token);
    setRefreshTokenService(data.refreshToken);
    return data;
  }

  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Real catalog tree (GET /workspace/get-tree, unfiltered) plus the caller's own effective
// permission keys (GET /permissions-resolver/me), combined into the nav tree the caller may
// actually see. Called once at login; the result is persisted via setRolesAuthenticationService and
// read back by getUserRolesAuthenticationService from then on, not re-fetched on every render.
export async function getPermissionsAuthenticationService(): Promise<PermissionModule[]> {
  const { data: tree, error: treeError } = await HttpInfrastructure.get<WorkspaceTreeItem[]>({
    url: AuthenticationEndPoints.WORKSPACE_TREE,
  });
  if (!tree) throw treeError || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);

  const { data: myPermissions, error: permissionsError } =
    await HttpInfrastructure.get<MyPermissionsResponseDto>({
      url: AuthenticationEndPoints.MY_PERMISSIONS,
    });
  if (!myPermissions) throw permissionsError || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);

  return buildPermissionTree(tree, new Set(myPermissions.permissionKeys));
}

// The caller's own effective permission keys ("<workspaceKey>.<actionKey>"), for checks finer than the
// workspace-level route guards (e.g. showing catalog edit controls only with PERMISSIONS_ADMINISTRATION.MANAGE).
export async function getMyPermissionKeysService(): Promise<string[]> {
  const { data, error } = await HttpInfrastructure.get<MyPermissionsResponseDto>({
    url: AuthenticationEndPoints.MY_PERMISSIONS,
  });

  if (data) return data.permissionKeys;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function validateEmailAuthenticationService(body: ValidateEmailDto) {
  const { data, error } = await HttpInfrastructure.post<ValidateEmailDtoResponse>({
    url: AuthenticationEndPoints.VALIDATE_EMAIL,
    body,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Resolves with the recovery session (its `token` authorizes the password reset) or throws: a wrong or expired code
// comes back as `false`, which is not an error status, so it is turned into one here. An account with a second factor
// resolves with the challenge instead; the caller trades it for the recovery session at POST /authentication/mfa.
export async function validateCodeAuthenticationService(
  body: ValidateCodeDto,
  credentialId: string
): Promise<LoginResponseDto | MfaRequiredResponseDto> {
  const { data, error } = await HttpInfrastructure.post<VerificationCodeResponseDto>({
    url: AuthenticationEndPoints.VALIDATE_CODE,
    body,
    headers: {
      [HeadersConst.CREDENTIAL_IDENTIFIER_HEADER]: credentialId,
    },
  });

  if (data) return data;
  if (data === false) throw new Error(INVALID_CODE_ERROR);
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// The account comes from the verification-code token (Bearer), as the backend requires — not from the stored
// credential identifier, which it ignores on this route.
export async function recoveryPasswordAuthenticationService(body: RecoveryPasswordDto) {
  const { password, recoveryToken } = body;
  const passwordEncoded = btoa(password);

  const { data, error } = await HttpInfrastructure.post({
    url: AuthenticationEndPoints.RECOVERY_PASSWORD,
    headers: {
      Authorization: `Bearer ${recoveryToken}`,
      [HeadersConst.CREDENTIAL_AUTH_HEADER]: passwordEncoded,
    },
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Public: the person has no session yet. The token travels in the body and the password in the credential header, like
// the rest of the API; the one-time key makes a double click harmless.
export async function activateAccountAuthenticationService(body: ActivateAccountDto) {
  const { token, password } = body;

  const { data, error } = await HttpInfrastructure.post<ActivatedAccountDto>({
    url: AuthenticationEndPoints.ACTIVATE,
    body: { token },
    headers: {
      [HeadersConst.CREDENTIAL_AUTH_HEADER]: btoa(password),
      'Idempotency-Key': crypto.randomUUID(),
    },
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// No manual Authorization header: ExternalApiInfrastructure's request interceptor already attaches
// `Bearer <token>` from localStorage on every call.
export async function validateSessionService() {
  const { data, error } = await HttpInfrastructure.get<ValidateSessionResponseDto>({
    url: AuthenticationEndPoints.VALIDATE_TOKEN_SESSION,
  });

  if (data && data.status) return true;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// True when the failure is the backend's maintenance 503. Any other failed session check ends the session, but the
// maintenance does not: the session may still be valid and the maintenance screen takes over.
export function isMaintenanceSessionError(error: unknown) {
  return (
    error instanceof ErrorExternalAppModel &&
    error.status === 503 &&
    error.code === MaintenanceConst.ERROR_CODE
  );
}

// Revokes the refresh token chain server-side (POST /authentication/logout, authenticated via the
// still-valid access token) before clearing local state — without this, a leaked refresh token would
// stay valid indefinitely after the user "logs out" in the UI. Local state is cleared either way so
// the user is never stuck unable to log out just because the backend call failed.
export async function logoutAuthenticationService(token: string) {
  if (!token) throw new Error(TOKEN_NOT_PROVIDED_MESSAGE);

  const refreshToken = getRefreshTokenService();
  try {
    if (refreshToken) {
      await HttpInfrastructure.post({
        url: AuthenticationEndPoints.LOGOUT,
        body: { refreshToken },
      });
    }
  } finally {
    clearKeysAuthenticationService();
  }
  return true;
}

/**
 * End Block API Services
 **/

/**
 * Begin Block LocalStorage Services
 **/
export function setTokenService(token: string) {
  LocalStorageInfrastructure.set(LocalStorageConst.TOKEN_SESSION, token);
}

export function setRefreshTokenService(refreshToken: string) {
  LocalStorageInfrastructure.set(LocalStorageConst.REFRESH_TOKEN, refreshToken);
}

export function getRefreshTokenService() {
  return LocalStorageInfrastructure.get<string>(LocalStorageConst.REFRESH_TOKEN, true);
}

export function clearKeysAuthenticationService() {
  LocalStorageInfrastructure.remove(LocalStorageConst.TOKEN_SESSION);
  LocalStorageInfrastructure.remove(LocalStorageConst.REFRESH_TOKEN);
  LocalStorageInfrastructure.remove(LocalStorageConst.ROL_USER);
  // The remembered theme only lives during a signed-in session (the login page must not inherit it).
  forgetLastTheme();
}

export function getTokenAuthenticationService() {
  return LocalStorageInfrastructure.get<string>(LocalStorageConst.TOKEN_SESSION, true);
}

// Reads back what setRolesAuthenticationService persisted at login (getPermissionsAuthenticationService's
// result) instead of re-fetching on every call — synchronous on purpose, consumed by
// routes/protected-routes.route.tsx's authProcess(), a plain function outside the component tree.
export function getUserRolesAuthenticationService(): PermissionModule[] {
  const roles = LocalStorageInfrastructure.get<PermissionModule[]>(
    LocalStorageConst.ROL_USER,
    true
  );
  return Array.isArray(roles) ? roles : [];
}

export function setRolesAuthenticationService(roles: PermissionModule[]) {
  LocalStorageInfrastructure.set(LocalStorageConst.ROL_USER, roles);
}

export function setCredentialIdAuthenticationService(credentialId: string) {
  LocalStorageInfrastructure.set(LocalStorageConst.CREDENTIAL, credentialId);
}

export function getCredentialIdAuthenticationService() {
  return LocalStorageInfrastructure.get<string>(LocalStorageConst.CREDENTIAL, true);
}

export function setEmailAuthenticationService(email: string) {
  LocalStorageInfrastructure.set(LocalStorageConst.EMAIL, email);
}

export function getEmailAuthenticationService() {
  return LocalStorageInfrastructure.get<string>(LocalStorageConst.EMAIL, true);
}

export function clearKeysRecoveryAuthenticationService() {
  LocalStorageInfrastructure.remove(LocalStorageConst.CREDENTIAL);
  LocalStorageInfrastructure.remove(LocalStorageConst.EMAIL);
}
/**
 * End Block LocalStorage Services
 **/
