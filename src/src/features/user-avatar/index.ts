// Ui
export { UserAvatarComponent } from './ui/user-avatar.component';
export { ProfilePhotoComponent } from './ui/profile-photo.component';
export type { PhotoNotifier } from './ui/profile-photo.component';
export { AdminRemovePhotoComponent } from './ui/admin-remove-photo.component';

// Api
export { userAvatarQueryKeys } from './api/user-avatar.queries';

// Lib
export {
  AVATAR_ACCEPTED_TYPES,
  AVATAR_MAX_BYTES,
  AvatarImageError,
  computeSquareCrop,
  prepareAvatarImage,
  validateAvatarFile,
} from './lib/prepare-avatar-image';

// Types
export type { AvatarFileProblem, AvatarResultDto } from './types';
