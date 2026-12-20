import { describe, expect, it } from 'vitest';

import {
  AVATAR_MAX_BYTES,
  AVATAR_OUTPUT_SIZE,
  chooseOutputType,
  computeSquareCrop,
  validateAvatarFile,
} from './prepare-avatar-image';

const file = (type: string, size = 1000): File => {
  const picked = new File(['x'], 'photo', { type });
  Object.defineProperty(picked, 'size', { value: size });
  return picked;
};

describe('validateAvatarFile', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])('accepts %s', (type) => {
    expect(validateAvatarFile(file(type))).toBeNull();
  });

  it('accepts exactly the size limit and refuses one byte more (AC3)', () => {
    expect(validateAvatarFile(file('image/png', AVATAR_MAX_BYTES))).toBeNull();
    expect(validateAvatarFile(file('image/png', AVATAR_MAX_BYTES + 1))).toBe('tooLarge');
  });

  it.each(['application/pdf', 'image/svg+xml', 'text/html', ''])('refuses %s (AC3)', (type) => {
    expect(validateAvatarFile(file(type))).toBe('invalidType');
  });

  it('refuses an empty file', () => {
    expect(validateAvatarFile(file('image/png', 0))).toBe('empty');
  });
});

describe('computeSquareCrop', () => {
  it('centers the crop on a wide image and scales it down to 512 (AC2)', () => {
    expect(computeSquareCrop(2000, 1000)).toEqual({
      sx: 500,
      sy: 0,
      side: 1000,
      output: AVATAR_OUTPUT_SIZE,
    });
  });

  it('centers the crop on a tall image', () => {
    expect(computeSquareCrop(1000, 3000)).toEqual({
      sx: 0,
      sy: 1000,
      side: 1000,
      output: AVATAR_OUTPUT_SIZE,
    });
  });

  it('keeps a square image whole', () => {
    expect(computeSquareCrop(800, 800)).toEqual({
      sx: 0,
      sy: 0,
      side: 800,
      output: AVATAR_OUTPUT_SIZE,
    });
  });

  it('never enlarges an image smaller than 512', () => {
    expect(computeSquareCrop(300, 200)).toEqual({ sx: 50, sy: 0, side: 200, output: 200 });
  });

  it('rounds an odd leftover to whole pixels', () => {
    const crop = computeSquareCrop(1001, 1000);
    expect(Number.isInteger(crop.sx)).toBe(true);
    expect(crop.side).toBe(1000);
  });
});

describe('chooseOutputType', () => {
  it('uses WebP when the browser can encode it and PNG otherwise', () => {
    expect(chooseOutputType(true)).toBe('image/webp');
    expect(chooseOutputType(false)).toBe('image/png');
  });
});
