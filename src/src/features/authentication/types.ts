// Libraries
import type { ItemType } from 'antd/es/menu/interface';

export interface LoginDto {
  email: string;
  password: string;
}

export interface ValidateEmailDto {
  email: string;
}

export interface ValidateCodeDto {
  code: string;
}

// The invitation link of the welcome email: its single-use token and the password the person chooses.
export interface ActivateAccountDto {
  token: string;
  password: string;
}

// The answer of the activation: the address of the account, to sign the person in with the password just chosen.
export interface ActivatedAccountDto {
  email: string;
}

export interface RecoveryPasswordDto {
  password: string;
  // Short-lived access token (amr "otp") returned by POST /authentication/verification-code: the backend only
  // accepts a recovery when it comes from that token, never from a client-supplied identifier.
  recoveryToken: string;
}

export interface LoginResponseDto {
  token: string;
  refreshToken: string;
  // True for an account created by an administrator: the next step is choosing its own password.
  mustChangePassword?: boolean;
}

// What the login and the verification code answer when the account has a second factor: no session yet, only a
// short-lived opaque challenge to trade for one at POST /authentication/mfa. A credential for `expiresInSeconds`.
export interface MfaRequiredResponseDto {
  mfaRequired: true;
  challengeToken: string;
  expiresInSeconds: number;
}

// The two good answers of the login and the verification code: a session, or the second-factor challenge.
export type SignInAnswerDto = LoginResponseDto | MfaRequiredResponseDto;

// POST /authentication/login answers `false` for wrong credentials (the Swagger `oneOf` of the backend).
export type LoginApiResponseDto = SignInAnswerDto | false;

// POST /authentication/verification-code answers `false` for a wrong or expired code, a session or a challenge otherwise.
export type VerificationCodeResponseDto = SignInAnswerDto | false;

// `app` is the six-digit code of the authenticator app, `recovery` one of the single-use backup codes.
export type MfaCodeMode = 'app' | 'recovery';

// POST /authentication/mfa: `code` is the six-digit app code or a recovery code (XXXXX-XXXXX).
export interface VerifyMfaDto {
  challengeToken: string;
  code: string;
}

// POST /authentication/mfa answers `false` for a wrong code and the session otherwise.
export type VerifyMfaApiResponseDto = LoginResponseDto | false;

export interface ValidateSessionResponseDto {
  status: boolean;
}

export interface RefreshResponseDto {
  token: string;
  refreshToken: string;
}

export interface PermissionModule extends Omit<ItemType, 'children'> {
  id?: string | number;
  // Stable backend catalog key (e.g. "USERS_ADMINISTRATION"), distinct from `key` below (the AntD
  // Menu item key, a number) — used by isContainedAnyRolesRequired for real role/permission gating.
  workspaceKey: string;
  route: string;
  group?: number;
  module?: PermissionModule[];
  children?: PermissionModule[];
  key: number;
  label: string;
  icon: string;
}

// GET /workspace/get-tree response shape: the full catalog tree, unfiltered by permissions.
export interface WorkspaceTreeItem {
  id: number;
  key: string;
  label: string;
  route?: string;
  icon?: string | null;
  group: number;
  children: WorkspaceTreeItem[];
}

// GET /permissions-resolver/me response shape: the caller's own effective permission keys.
export interface MyPermissionsResponseDto {
  permissionKeys: string[];
}

export interface ValidateEmailDtoResponse {
  credential: string;
}

export interface AuthenticationStateReducer {
  userLogged: unknown;
  isLogged: boolean;
  isError: boolean;
  error: unknown;
  isCheckingSession: boolean;
  isValidSession: boolean;
  uidUserRecoveryPassword: string;
  // The verification-code token used by the new-password screen. Memory only (never localStorage): it is a
  // credential, and a page reload simply restarts the recovery flow.
  recoveryToken: string;
  isDrawer: boolean;
}

export type SingleAuthenticationStatePayload<K extends keyof AuthenticationStateReducer> = {
  prop: K;
  value: AuthenticationStateReducer[K];
};

export type MultiAuthenticationStatePayload = Partial<AuthenticationStateReducer>;
