// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { describe, expect, it, vi } from 'vitest';

import { ErrorExternalAppModel } from '@shared/lib/models/aggregates/error-external-app.model';
import {
  MFA_ALREADY_ENABLED_CODE,
  MFA_INVALID_CODE_CODE,
  MFA_NO_SETUP_CODE,
} from './two-step-verification.const';
import {
  CODE_ACCEPTED_MESSAGE,
  CODE_LENGTH_MESSAGE,
  PASSWORD_REQUIRED_MESSAGE,
  WRONG_PASSWORD_ERROR,
} from './two-step-verification.messages.const';
import {
  buildRecoveryCodesText,
  downloadTextFile,
  formatSecretKey,
  getMfaErrorKey,
  normalizeVerificationCode,
  validateConfirmCodeSchema,
  validatePasswordAndCodeSchema,
} from './two-step-verification.util';

describe('formatSecretKey', () => {
  it('groups the key in fours so it can be read and typed', () => {
    expect(formatSecretKey('1234567890123456')).toBe('1234 5678 9012 3456');
    expect(formatSecretKey('1234567890')).toBe('1234 5678 90');
  });
});

describe('normalizeVerificationCode', () => {
  it('keeps a six-digit app code as it is, without spaces', () => {
    expect(normalizeVerificationCode(' 123 456 ')).toBe('123456');
  });

  it('writes a recovery code as XXXXX-XXXXX in capitals, however it was typed', () => {
    expect(normalizeVerificationCode('abcde'.repeat(2))).toBe('ABCDE-ABCDE');
    expect(normalizeVerificationCode('abcde-abcde')).toBe('ABCDE-ABCDE');
  });

  it('leaves anything else for the schema to reject', () => {
    expect(normalizeVerificationCode('12ab')).toBe('12AB');
  });
});

describe('validateConfirmCodeSchema', () => {
  it('needs exactly six digits', async () => {
    await expect(validateConfirmCodeSchema.validate({ code: '123456' })).resolves.toBeDefined();
    await expect(validateConfirmCodeSchema.validate({ code: '12345' })).rejects.toThrow(
      CODE_LENGTH_MESSAGE
    );
    await expect(validateConfirmCodeSchema.validate({ code: '12345a' })).rejects.toThrow(
      CODE_LENGTH_MESSAGE
    );
  });
});

describe('validatePasswordAndCodeSchema', () => {
  const PASSWORD = 'Password2026*'; // pragma: allowlist secret

  it('accepts the password with an app code or a recovery code', async () => {
    await expect(
      validatePasswordAndCodeSchema.validate({ password: PASSWORD, code: '123456' })
    ).resolves.toBeDefined();
    await expect(
      validatePasswordAndCodeSchema.validate({ password: PASSWORD, code: 'ABCDE-ABCDE' })
    ).resolves.toBeDefined();
  });

  it('requires both fields', async () => {
    await expect(
      validatePasswordAndCodeSchema.validate({ password: '', code: '123456' })
    ).rejects.toThrow(PASSWORD_REQUIRED_MESSAGE);
    await expect(
      validatePasswordAndCodeSchema.validate({ password: PASSWORD, code: '12' })
    ).rejects.toThrow(CODE_ACCEPTED_MESSAGE);
  });
});

describe('getMfaErrorKey', () => {
  const backendError = (code: string, status: number) =>
    new ErrorExternalAppModel(code, 'backend text', '', '', status);

  it.each([
    [new Error(WRONG_PASSWORD_ERROR), 'wrongPassword'],
    [backendError(MFA_INVALID_CODE_CODE, 400), 'invalidCode'],
    [backendError(MFA_NO_SETUP_CODE, 409), 'noSetup'],
    [backendError(MFA_ALREADY_ENABLED_CODE, 409), 'alreadyEnabled'],
    [backendError('GLOBAL-003', 429), 'tooManyAttempts'],
    [backendError('X', 500), 'generic'],
    [new Error('boom'), 'generic'],
    [undefined, 'generic'],
  ])('maps %j to %s, never to the backend text', (error, key) => {
    expect(getMfaErrorKey(error)).toBe(key);
  });
});

describe('buildRecoveryCodesText', () => {
  it('lists one code per line', () => {
    expect(buildRecoveryCodesText(['AAAAA-AAAAA', 'BBBBB-BBBBB'])).toBe(
      'AAAAA-AAAAA\nBBBBB-BBBBB\n'
    );
  });
});

describe('downloadTextFile', () => {
  it('offers the text as a file through a temporary link and releases it', () => {
    const createObjectURL = vi.fn(() => 'blob:fake');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadTextFile('recovery-codes.txt', 'AAAAA-AAAAA\n');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
    expect(document.querySelector('a[download]')).toBeNull();
    click.mockRestore();
  });
});
