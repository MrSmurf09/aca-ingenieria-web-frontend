// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Services
import { UserAvatarEndPoints } from './user-avatar.end-points';

// Types
import type { AvatarResultDto } from '../types';

// The photo bytes of a user. The backend streams them behind the token, so they are fetched as a blob with the API
// client (an <img src> could not send the Authorization header).
export async function getUserAvatarService(userId: number, options?: { signal?: AbortSignal }) {
  const { data, error } = await HttpInfrastructure.get<Blob>({
    url: UserAvatarEndPoints.USER_AVATAR(userId),
    isContainFiles: true,
    ...options,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Sets (or replaces) the caller's own photo; the account comes from the token.
export async function setMyAvatarService(image: Blob, fileName: string) {
  const body = new FormData();
  body.append('file', image, fileName);
  const { data, error } = await HttpInfrastructure.put<AvatarResultDto>({
    url: UserAvatarEndPoints.MY_AVATAR,
    body,
    isContainFiles: true,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function removeMyAvatarService() {
  const { data, error } = await HttpInfrastructure.delete<AvatarResultDto>({
    url: UserAvatarEndPoints.MY_AVATAR,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Moderation: an administrator removes another user's photo.
export async function removeUserAvatarService(userId: number) {
  const { data, error } = await HttpInfrastructure.delete<AvatarResultDto>({
    url: UserAvatarEndPoints.USER_AVATAR(userId),
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}
