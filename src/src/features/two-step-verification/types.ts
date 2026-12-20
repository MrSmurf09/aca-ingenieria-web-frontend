// GET /mfa/status. A 404 on that route means the backend has two-step verification switched off.
export interface MfaStatusDto {
  enabled: boolean;
  recoveryCodesRemaining: number;
}

// POST /mfa/setup. `secret` and `otpauthUri` are `null` when the answer is an idempotent replay: the backend keeps
// neither, so the user must start the setup again.
export interface MfaSetupDto {
  secret: string | null;
  otpauthUri: string | null;
}

export interface ConfirmMfaDto {
  code: string;
}

// What disabling and regenerating the recovery codes ask for: the current password (sent base64 in the
// `credential-auth` header, like the login) and a code of the second factor.
export interface MfaPasswordAndCodeDto {
  password: string;
  code: string;
}

// POST /mfa/confirm and POST /mfa/recovery-codes: the set is shown once. `null` on an idempotent replay.
export interface MfaRecoveryCodesDto {
  recoveryCodes: string[] | null;
}
