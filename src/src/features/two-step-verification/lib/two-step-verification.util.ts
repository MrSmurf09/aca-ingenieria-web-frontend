// Libraries
import * as Yup from 'yup';

// Models
import { hasErrorStatus } from '@shared/lib/models/aggregates/error-external-app.util';

// Constants
import {
  MFA_ALREADY_ENABLED_CODE,
  MFA_INVALID_CODE_CODE,
  MFA_NO_SETUP_CODE,
} from './two-step-verification.const';

// Messages
import {
  CODE_ACCEPTED_MESSAGE,
  CODE_LENGTH_MESSAGE,
  PASSWORD_REQUIRED_MESSAGE,
  WRONG_PASSWORD_ERROR,
} from './two-step-verification.messages.const';

const APP_CODE_PATTERN = /^\d{6}$/;
const RECOVERY_CODE_PATTERN = /^[A-Z0-9]{5}-[A-Z0-9]{5}$/;
const SECRET_GROUP_LENGTH = 4;
const RECOVERY_GROUP_LENGTH = 5;

// The text key shown next to the QR, in groups of four: easier to read aloud, copy by eye and type into an app.
export function formatSecretKey(secret: string): string {
  return (secret.match(new RegExp(`.{1,${SECRET_GROUP_LENGTH}}`, 'g')) ?? []).join(' ');
}

// What the backend receives: the app code without spaces, a recovery code as XXXXX-XXXXX in capitals however the user
// typed it. Anything else comes back cleaned but unchanged in shape, and the schema rejects it.
export function normalizeVerificationCode(value: string): string {
  const compact = value.replace(/[\s-]/g, '').toUpperCase();
  if (APP_CODE_PATTERN.test(compact)) return compact;
  if (compact.length === RECOVERY_GROUP_LENGTH * 2) {
    return `${compact.slice(0, RECOVERY_GROUP_LENGTH)}-${compact.slice(RECOVERY_GROUP_LENGTH)}`;
  }
  return compact;
}

// Setup confirmation: only the app's six-digit code exists at that point.
export const validateConfirmCodeSchema = Yup.object({
  code: Yup.string().matches(APP_CODE_PATTERN, CODE_LENGTH_MESSAGE).required(CODE_LENGTH_MESSAGE),
});

// Setup, first step: only the current password.
export const validateSetupPasswordSchema = Yup.object({
  password: Yup.string().required(PASSWORD_REQUIRED_MESSAGE),
});

// Disable and regenerate: the current password plus a code, which may be one of the recovery codes (the device may be
// the very reason the user is here).
export const validatePasswordAndCodeSchema = Yup.object({
  password: Yup.string().required(PASSWORD_REQUIRED_MESSAGE),
  code: Yup.string()
    .required(CODE_ACCEPTED_MESSAGE)
    .test(
      'verification-code',
      CODE_ACCEPTED_MESSAGE,
      (value) =>
        APP_CODE_PATTERN.test(normalizeVerificationCode(value ?? '')) ||
        RECOVERY_CODE_PATTERN.test(normalizeVerificationCode(value ?? ''))
    ),
});

export type MfaErrorKey =
  | 'wrongPassword'
  | 'invalidCode'
  | 'invalidPasswordOrCode'
  | 'noSetup'
  | 'alreadyEnabled'
  | 'tooManyAttempts'
  | 'generic';

// The key (under `errors.*` in the locale) of the translated message for a failed call. The backend's own text is never
// shown: it is generic by design and a translation is the one the user can read.
export function getMfaErrorKey(error: unknown): MfaErrorKey {
  if ((error as { message?: string } | null)?.message === WRONG_PASSWORD_ERROR) {
    return 'wrongPassword';
  }
  const code = (error as { code?: string } | null)?.code;
  if (code === MFA_INVALID_CODE_CODE) return 'invalidCode';
  if (code === MFA_NO_SETUP_CODE) return 'noSetup';
  if (code === MFA_ALREADY_ENABLED_CODE) return 'alreadyEnabled';
  if (hasErrorStatus(error, 429)) return 'tooManyAttempts';
  return 'generic';
}

export function buildRecoveryCodesText(codes: string[]): string {
  return `${codes.join('\n')}\n`;
}

// A Blob and a temporary link with `download`: no library, nothing is sent anywhere, and the object URL is released
// right after the click.
export function downloadTextFile(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
