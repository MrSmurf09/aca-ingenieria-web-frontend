// Libraries
import * as Yup from 'yup';

// Messages
import {
  CURRENT_PASSWORD_REQUIRED_MESSAGE,
  EMAIL_INVALID_MESSAGE,
  NAME_MIN_LENGTH_MESSAGE,
  NICKNAME_MIN_LENGTH_MESSAGE,
  PASSWORD_CONFIRMATION_REQUIRED_MESSAGE,
  PASSWORD_MISMATCH_MESSAGE,
  PASSWORD_REQUIREMENTS_MESSAGE,
  REQUIRED_MESSAGE,
} from './settings-profile.messages.const';

// Types
import type { MyProfileDto, ProfileFormValues, UpdateMyProfileDto } from '../types';

export interface PasswordRuleStatus {
  minLength: boolean;
  digit: boolean;
  uppercase: boolean;
  special: boolean;
}

export const PASSWORD_MIN_LENGTH = 10;

// Same rules as the recovery flow's new-password screen (features/authentication), one flag per rule so
// the page can light each requirement independently.
export function getPasswordRuleStatus(password: string): PasswordRuleStatus {
  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    digit: /\d/.test(password),
    uppercase: /[A-Z]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
}

export function isPasswordChangeRequested(
  values: Pick<ProfileFormValues, 'currentPassword' | 'newPassword' | 'newPasswordConfirmation'>
): boolean {
  return Boolean(values.currentPassword || values.newPassword || values.newPasswordConfirmation);
}

// Only the basic fields the user actually changed, or null when nothing changed — the page then skips the
// request entirely.
export function getProfileChanges(
  profile: Pick<MyProfileDto, 'name' | 'nickName' | 'email'>,
  values: Pick<ProfileFormValues, 'name' | 'nickName' | 'email'>
): UpdateMyProfileDto | null {
  const changes: UpdateMyProfileDto = {};
  (['name', 'nickName', 'email'] as const).forEach((field) => {
    const value = values[field].trim();
    if (value !== profile[field]) changes[field] = value;
  });
  return Object.keys(changes).length > 0 ? changes : null;
}

// The password section is optional: its fields are only validated once the user starts filling any of them.
const isChanging = (context: Yup.TestContext) =>
  isPasswordChangeRequested(context.parent as ProfileFormValues);

export const validateProfileSchema = Yup.object({
  name: Yup.string().trim().min(3, NAME_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
  nickName: Yup.string().trim().min(3, NICKNAME_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
  email: Yup.string().trim().email(EMAIL_INVALID_MESSAGE).required(REQUIRED_MESSAGE),
  currentPassword: Yup.string().test(
    'current-password-required',
    CURRENT_PASSWORD_REQUIRED_MESSAGE,
    function (value) {
      return !isChanging(this) || Boolean(value);
    }
  ),
  newPassword: Yup.string().test(
    'password-complexity',
    PASSWORD_REQUIREMENTS_MESSAGE,
    function (value) {
      return !isChanging(this) || Object.values(getPasswordRuleStatus(value ?? '')).every(Boolean);
    }
  ),
  newPasswordConfirmation: Yup.string()
    .test('confirmation-required', PASSWORD_CONFIRMATION_REQUIRED_MESSAGE, function (value) {
      return !isChanging(this) || Boolean(value);
    })
    .test('confirmation-match', PASSWORD_MISMATCH_MESSAGE, function (value) {
      return !isChanging(this) || value === (this.parent as ProfileFormValues).newPassword;
    }),
});
