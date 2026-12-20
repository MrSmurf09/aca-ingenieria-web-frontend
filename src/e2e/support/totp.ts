// Libraries
import { createHmac } from 'node:crypto';

// RFC 6238 time-based one-time codes with `node:crypto`, for the e2e suite only: it reads the key the setup screen shows
// and computes what an authenticator app would. SHA-1, 6 digits and 30 seconds are what authenticator apps support and
// what the backend uses. `totp.test.ts` checks it against the RFC's own vectors.

export const TOTP_STEP_SECONDS = 30;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; // pragma: allowlist secret
const BITS_PER_CHARACTER = 5;
const BITS_PER_BYTE = 8;

// RFC 4648 base32, as the setup key is written: case, spaces and `=` padding do not matter.
export function base32Decode(input: string): Buffer {
  const clean = input.replace(/[\s=]/g, '').toUpperCase();
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of clean) {
    const value = BASE32_ALPHABET.indexOf(character);
    if (value === -1) throw new Error(`"${character}" is not a base32 character`);
    buffer = (buffer << BITS_PER_CHARACTER) | value;
    bits += BITS_PER_CHARACTER;
    if (bits >= BITS_PER_BYTE) {
      bits -= BITS_PER_BYTE;
      bytes.push((buffer >>> bits) & 0xff);
      buffer &= (1 << bits) - 1;
    }
  }
  return Buffer.from(bytes);
}

// RFC 4226 section 5.3: HMAC-SHA1 of the 8-byte counter, then the dynamic truncation to `digits` digits.
export function counterCode(key: Buffer, counter: number, digits = 6): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac('sha1', key).update(message).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const binary = hmac.readUInt32BE(offset) & 0x7fffffff;
  return String(binary % 10 ** digits).padStart(digits, '0');
}

// The 30-second window a moment falls in. The backend refuses a code whose step is not greater than the last accepted one.
export function totpStep(timeMs: number = Date.now(), stepSeconds = TOTP_STEP_SECONDS): number {
  return Math.floor(timeMs / 1000 / stepSeconds);
}

export function totp(
  secretBase32: string,
  options: { timeMs?: number; digits?: number } = {}
): string {
  const { timeMs = Date.now(), digits = 6 } = options;
  return counterCode(base32Decode(secretBase32), totpStep(timeMs), digits);
}

// Waits until the clock is in a later step than `step`, and not at the very edge of it, so a code computed afterwards is
// one the backend has not seen and does not cross a boundary on its way there. Returns the step to use.
export async function waitForStepAfter(step: number): Promise<number> {
  const stepMs = TOTP_STEP_SECONDS * 1000;
  const edgeMs = 1500;
  for (;;) {
    const now = Date.now();
    const intoStep = now % stepMs;
    if (totpStep(now) > step && intoStep > edgeMs && intoStep < stepMs - edgeMs) {
      return totpStep(now);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}
