// Api
export {
  loginAuthenticationService,
  verifyMfaAuthenticationService,
  refreshTokenService,
  getPermissionsAuthenticationService,
  validateEmailAuthenticationService,
  validateCodeAuthenticationService,
  recoveryPasswordAuthenticationService,
  activateAccountAuthenticationService,
  validateSessionService,
  isMaintenanceSessionError,
  logoutAuthenticationService,
  getTokenAuthenticationService,
  getRefreshTokenService,
  getUserRolesAuthenticationService,
  setRolesAuthenticationService,
  setCredentialIdAuthenticationService,
  getCredentialIdAuthenticationService,
  setEmailAuthenticationService,
  getEmailAuthenticationService,
  clearKeysAuthenticationService,
  clearKeysRecoveryAuthenticationService,
} from './api/authentication.service';

// Queries
export {
  useActivateAccountMutation,
  useMyPermissionKeysQuery,
  useUserRolesQuery,
  useValidateSessionQuery,
  useVerifyMfaMutation,
} from './api/authentication.queries';

// Store
export {
  AuthenticationReducer,
  setStateAuthenticationReducer,
  resetStateAuthenticationReducer,
  setMultiStateAuthenticationReducer,
} from './store/authentication.reducer';

// Components
export { MfaChallengeComponent } from './components/mfa-challenge/mfa-challenge.component';
export { SocialLoginButtonsComponent } from './components/social-login-buttons/social-login-buttons.component';

// Lib
export {
  getLandingRoute,
  isContainedAnyRolesRequired,
  isMfaRequired,
  validateLoginSchema,
  validateRecoveryPasswordSchema,
  validateCodeSchema,
  validateNewPasswordSchema,
} from './lib/authentication.util';

export { SOCIAL_PROVIDERS } from './lib/social-providers.const';

// Messages
export {
  INVALID_CREDENTIALS_ERROR,
  INVALID_CODE_ERROR,
  INVALID_MFA_CODE_ERROR,
} from './lib/authentication.messages.const';

// Types
export type { SocialProvider } from './components/social-login-buttons/social-login-buttons.component.type';
export type {
  LoginDto,
  ValidateEmailDto,
  ValidateCodeDto,
  RecoveryPasswordDto,
  LoginResponseDto,
  MfaRequiredResponseDto,
  VerifyMfaDto,
  ValidateSessionResponseDto,
  PermissionModule,
  ValidateEmailDtoResponse,
  AuthenticationStateReducer,
} from './types';
