// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';
import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Models
import { hasErrorStatus } from '@shared/lib/models/aggregates/error-external-app.util';

// Endpoints
import { TwoStepVerificationEndPoints } from './two-step-verification.end-points';

// Messages
import { WRONG_PASSWORD_ERROR } from '../lib/two-step-verification.messages.const';

// Types
import type {
  ConfirmMfaDto,
  MfaPasswordAndCodeDto,
  MfaRecoveryCodesDto,
  MfaSetupDto,
  MfaStatusDto,
} from '../types';

// Every state-changing route is idempotent: the caller sends one UUID per opening of its modal, so a retry of the same
// submit (double click, a timeout) never runs twice. A replay answers `null` for the secrets, which the backend does
// not keep: the callers treat that as "start again", never as a crash.
const IDEMPOTENCY_HEADER = 'Idempotency-Key';

// `null` means the backend has two-step verification off (the whole /mfa/* family answers 404), so the profile shows
// nothing instead of an error. Any other failure throws.
export async function getMfaStatusService(options?: { signal?: AbortSignal }) {
  const { data, error } = await HttpInfrastructure.get<MfaStatusDto>({
    url: TwoStepVerificationEndPoints.STATUS,
    ...options,
  });

  if (data) return data;
  if (hasErrorStatus(error, 404)) return null;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// The setup re-asks for the current password (base64 in `credential-auth`, like disable and regenerate), so a stolen
// session alone cannot add a device. A wrong password is a 400 `AUTH-008`, a throttle or lockout a 429; the body stays empty.
export async function startMfaSetupService(password: string, idempotencyKey: string) {
  const { data, error } = await HttpInfrastructure.post<MfaSetupDto>({
    url: TwoStepVerificationEndPoints.SETUP,
    headers: {
      [HeadersConst.CREDENTIAL_AUTH_HEADER]: btoa(password),
      [IDEMPOTENCY_HEADER]: idempotencyKey,
    },
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Activates the second factor and returns the recovery codes, the only time they are shown.
export async function confirmMfaService(body: ConfirmMfaDto, idempotencyKey: string) {
  const { data, error } = await HttpInfrastructure.post<MfaRecoveryCodesDto>({
    url: TwoStepVerificationEndPoints.CONFIRM,
    body,
    headers: { [IDEMPOTENCY_HEADER]: idempotencyKey },
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// The two routes below re-ask for the current password (base64 in `credential-auth`, like the login) plus a code. A wrong
// password comes back as `false` so the backend can count it; a wrong code is a 400, a throttle or lockout a 429.
export async function disableMfaService(
  { password, code }: MfaPasswordAndCodeDto,
  idempotencyKey: string
) {
  const { data, error } = await HttpInfrastructure.post<unknown>({
    url: TwoStepVerificationEndPoints.DISABLE,
    body: { code },
    headers: {
      [HeadersConst.CREDENTIAL_AUTH_HEADER]: btoa(password),
      [IDEMPOTENCY_HEADER]: idempotencyKey,
    },
  });

  if (data === false) throw new Error(WRONG_PASSWORD_ERROR);
  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// A new set replaces the old one; the old codes stop working.
export async function regenerateRecoveryCodesService(
  { password, code }: MfaPasswordAndCodeDto,
  idempotencyKey: string
) {
  const { data, error } = await HttpInfrastructure.post<MfaRecoveryCodesDto | false>({
    url: TwoStepVerificationEndPoints.RECOVERY_CODES,
    body: { code },
    headers: {
      [HeadersConst.CREDENTIAL_AUTH_HEADER]: btoa(password),
      [IDEMPOTENCY_HEADER]: idempotencyKey,
    },
  });

  if (data === false) throw new Error(WRONG_PASSWORD_ERROR);
  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}
