// Types
import type { AvatarFileProblem } from '../types';

// Same limits as the backend (5 MB, png / jpeg / webp / gif), checked here first so a wrong file never travels.
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;
// The photo is cropped to a square and scaled down to this side before it is uploaded.
export const AVATAR_OUTPUT_SIZE = 512;
// A bigger image is refused instead of decoded: it could freeze the tab.
export const AVATAR_MAX_PIXELS = 40_000_000;

export class AvatarImageError extends Error {
  readonly problem: AvatarFileProblem;

  constructor(problem: AvatarFileProblem) {
    super(problem);
    this.problem = problem;
  }
}

export interface SquareCrop {
  // Top-left corner and side of the square taken from the source image.
  sx: number;
  sy: number;
  side: number;
  // Side of the image that is uploaded: never larger than the crop (a small image is not enlarged).
  output: number;
}

export function validateAvatarFile(file: File): AvatarFileProblem | null {
  if (!(AVATAR_ACCEPTED_TYPES as readonly string[]).includes(file.type)) return 'invalidType';
  if (file.size === 0) return 'empty';
  if (file.size > AVATAR_MAX_BYTES) return 'tooLarge';
  return null;
}

// Centered square crop of a width x height image.
export function computeSquareCrop(width: number, height: number): SquareCrop {
  const side = Math.min(width, height);
  return {
    sx: Math.floor((width - side) / 2),
    sy: Math.floor((height - side) / 2),
    side,
    output: Math.min(side, AVATAR_OUTPUT_SIZE),
  };
}

export function chooseOutputType(supportsWebp: boolean): 'image/webp' | 'image/png' {
  return supportsWebp ? 'image/webp' : 'image/png';
}

// A canvas that cannot encode WebP silently answers PNG, so the data URL tells which one the browser really has.
function canEncodeWebp(): boolean {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL('image/webp').startsWith('data:image/webp');
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new AvatarImageError('decodeFailed'))),
      type,
      0.9
    );
  });
}

// Validates, decodes, center-crops to a square and re-encodes (WebP, PNG as fallback). A GIF is reduced to its first
// frame: a canvas cannot keep an animation. Throws AvatarImageError with the reason when the file is refused.
export async function prepareAvatarImage(file: File): Promise<Blob> {
  const problem = validateAvatarFile(file);
  if (problem) throw new AvatarImageError(problem);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new AvatarImageError('decodeFailed');
  }

  try {
    if (bitmap.width * bitmap.height > AVATAR_MAX_PIXELS)
      throw new AvatarImageError('tooManyPixels');
    const { sx, sy, side, output } = computeSquareCrop(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = output;
    canvas.height = output;
    const context = canvas.getContext('2d');
    if (!context) throw new AvatarImageError('decodeFailed');
    context.drawImage(bitmap, sx, sy, side, side, 0, 0, output, output);
    return await toBlob(canvas, chooseOutputType(canEncodeWebp()));
  } finally {
    bitmap.close();
  }
}
