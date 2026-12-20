import { describe, expect, it } from 'vitest';

import { base32Decode, counterCode, totp, totpStep } from './totp';

// RFC 6238 appendix B, SHA-1: the shared secret is the ASCII string "12345678901234567890" and the codes have 8 digits.
const RFC_KEY = Buffer.from('12345678901234567890', 'ascii');
const RFC_VECTORS: [timeSeconds: number, code: string][] = [
  [59, '94287082'],
  [1111111109, '07081804'],
  [1111111111, '14050471'],
  [1234567890, '89005924'],
  [2000000000, '69279037'],
  [20000000000, '65353130'],
];

// The inverse of base32Decode, only for these tests: it writes the RFC key the way a setup screen shows a secret.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; // pragma: allowlist secret
function base32Encode(bytes: Buffer): string {
  let bits = '';
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  const groups = bits.match(/.{1,5}/g) ?? [];
  return groups.map((group) => ALPHABET[parseInt(group.padEnd(5, '0'), 2)]).join('');
}

describe('counterCode / totp against the RFC 6238 test vectors', () => {
  it.each(RFC_VECTORS)('gives the 8-digit code of the RFC at t=%i', (timeSeconds, expected) => {
    expect(counterCode(RFC_KEY, totpStep(timeSeconds * 1000), 8)).toBe(expected);
  });

  it('gives the same codes with 6 digits (the last six of the 8)', () => {
    for (const [timeSeconds, expected] of RFC_VECTORS) {
      expect(counterCode(RFC_KEY, totpStep(timeSeconds * 1000))).toBe(expected.slice(-6));
    }
  });

  it('takes the key as base32 and the time in milliseconds', () => {
    const secret = base32Encode(RFC_KEY);

    expect(totp(secret, { timeMs: 59_000, digits: 8 })).toBe('94287082');
    expect(totp(secret, { timeMs: 1_111_111_109_000 })).toBe('081804');
  });

  it('changes every 30 seconds', () => {
    const secret = base32Encode(RFC_KEY);

    expect(totp(secret, { timeMs: 30_000 })).not.toBe(totp(secret, { timeMs: 29_999 }));
    expect(totp(secret, { timeMs: 30_000 })).toBe(totp(secret, { timeMs: 59_999 }));
  });
});

describe('base32Decode', () => {
  it('reads back what the test encoder wrote, for keys of any length', () => {
    for (const length of [1, 2, 3, 4, 5, 10, 20, 32]) {
      const bytes = Buffer.from(Array.from({ length }, (_, index) => (index * 37 + 11) % 256));

      expect(base32Decode(base32Encode(bytes)).equals(bytes)).toBe(true);
    }
  });

  it('ignores spaces, padding and case, like the key shown on screen', () => {
    const grouped =
      base32Encode(RFC_KEY)
        .toLowerCase()
        .replace(/(.{4})/g, '$1 ') + '====';

    expect(base32Decode(grouped).equals(RFC_KEY)).toBe(true);
  });

  it('rejects a character outside the alphabet', () => {
    expect(() => base32Decode('ABC1')).toThrow();
  });
});
