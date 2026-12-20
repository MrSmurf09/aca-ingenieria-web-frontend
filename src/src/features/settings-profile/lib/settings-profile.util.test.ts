import { describe, it, expect } from 'vitest';
import {
  getPasswordRuleStatus,
  getProfileChanges,
  isPasswordChangeRequested,
  validateProfileSchema,
} from './settings-profile.util';
import { PASSWORD_REQUIREMENTS_MESSAGE } from './settings-profile.messages.const';

// Test-only sample passwords (not credentials). Kept in one place so the secrets scanner's entropy check
// (checkov CKV_SECRET_6) sees each literal once, on a line marked as an allowed sample.
const STRONG_PASSWORD = 'Strong-Pass-1'; // pragma: allowlist secret
const OTHER_STRONG_PASSWORD = 'Strong-Pass-2'; // pragma: allowlist secret
const CURRENT_PASSWORD = 'Old-Pass-1234'; // pragma: allowlist secret
const WEAK_PASSWORD = 'weak-password'; // pragma: allowlist secret

const baseValues = {
  name: 'Alice',
  nickName: 'alice',
  email: 'alice@example.comm',
  currentPassword: '',
  newPassword: '',
  newPasswordConfirmation: '',
};

describe('validateProfileSchema', () => {
  it('accepts valid basic data without touching the password section', async () => {
    await expect(validateProfileSchema.validate(baseValues)).resolves.toBeDefined();
  });

  it('rejects a name or nickname shorter than 3 characters', async () => {
    await expect(validateProfileSchema.validate({ ...baseValues, name: 'Al' })).rejects.toThrow();
    await expect(
      validateProfileSchema.validate({ ...baseValues, nickName: 'al' })
    ).rejects.toThrow();
  });

  it('rejects an invalid email', async () => {
    await expect(
      validateProfileSchema.validate({ ...baseValues, email: 'not-an-email' })
    ).rejects.toThrow();
  });

  it('requires the current password once a new one is typed', async () => {
    await expect(
      validateProfileSchema.validate({
        ...baseValues,
        newPassword: STRONG_PASSWORD,
        newPasswordConfirmation: STRONG_PASSWORD,
      })
    ).rejects.toThrow();
  });

  it('rejects a new password that misses a rule or does not match its confirmation', async () => {
    await expect(
      validateProfileSchema.validate({
        ...baseValues,
        currentPassword: CURRENT_PASSWORD,
        newPassword: WEAK_PASSWORD,
        newPasswordConfirmation: WEAK_PASSWORD,
      })
    ).rejects.toThrow(PASSWORD_REQUIREMENTS_MESSAGE);
    await expect(
      validateProfileSchema.validate({
        ...baseValues,
        currentPassword: CURRENT_PASSWORD,
        newPassword: STRONG_PASSWORD,
        newPasswordConfirmation: OTHER_STRONG_PASSWORD,
      })
    ).rejects.toThrow();
  });

  it('accepts a complete and valid password change', async () => {
    await expect(
      validateProfileSchema.validate({
        ...baseValues,
        currentPassword: CURRENT_PASSWORD,
        newPassword: STRONG_PASSWORD,
        newPasswordConfirmation: STRONG_PASSWORD,
      })
    ).resolves.toBeDefined();
  });
});

describe('getPasswordRuleStatus', () => {
  it('reports each rule independently', () => {
    expect(getPasswordRuleStatus('')).toEqual({
      minLength: false,
      digit: false,
      uppercase: false,
      special: false,
    });
    expect(getPasswordRuleStatus(STRONG_PASSWORD)).toEqual({
      minLength: true,
      digit: true,
      uppercase: true,
      special: true,
    });
    expect(getPasswordRuleStatus('lowercase-only')).toMatchObject({
      uppercase: false,
      digit: false,
    });
  });
});

describe('isPasswordChangeRequested', () => {
  it('is true as soon as any password field has a value', () => {
    expect(isPasswordChangeRequested(baseValues)).toBe(false);
    expect(isPasswordChangeRequested({ ...baseValues, newPasswordConfirmation: 'x' })).toBe(true);
  });
});

describe('getProfileChanges', () => {
  const profile = { name: 'Alice', nickName: 'alice', email: 'alice@example.comm' };

  it('returns null when nothing changed (extra spaces ignored)', () => {
    expect(getProfileChanges(profile, { ...profile, name: ' Alice ' })).toBeNull();
  });

  it('returns only the changed fields, trimmed', () => {
    expect(getProfileChanges(profile, { ...profile, email: ' new@example.comm ' })).toEqual({
      email: 'new@example.comm',
    });
  });
});
