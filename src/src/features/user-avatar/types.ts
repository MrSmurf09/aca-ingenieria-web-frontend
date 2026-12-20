// What the API answers after setting or removing a photo.
export interface AvatarResultDto {
  avatarFileId: number | null;
}

// Why a picked file cannot become a photo (each one is a text key in the `user-avatar` locale).
export type AvatarFileProblem =
  'empty' | 'invalidType' | 'tooLarge' | 'tooManyPixels' | 'decodeFailed';
