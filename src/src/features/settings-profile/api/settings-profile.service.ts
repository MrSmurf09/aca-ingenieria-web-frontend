// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';
import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Services
import { SettingsProfileEndPoints } from './settings-profile.end-points';

// Utils
import { WRONG_CURRENT_PASSWORD_ERROR } from '../lib/settings-profile.messages.const';

// Types
import type { ChangeMyPasswordDto, MyProfileDto, UpdateMyProfileDto } from '../types';

// The caller's own profile — the backend takes the account from the token, never from an id.
export async function getMyProfileService(options?: { signal?: AbortSignal }) {
  const { data, error } = await HttpInfrastructure.get<MyProfileDto>({
    url: SettingsProfileEndPoints.MY_PROFILE,
    ...options,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Basic data only. The password never travels here: PUT /user/update-user ignores it on purpose
// (backend user-roles-permissions spec, Flow 23).
export async function updateMyProfileService(body: UpdateMyProfileDto) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: SettingsProfileEndPoints.UPDATE_MY_PROFILE,
    body,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// The backend answers `false` (not an HTTP error) when the current password is wrong, so it can count
// the failed attempt without revealing anything else; that case becomes a dedicated error the page
// can translate. On success the backend has already revoked every refresh token of the account.
export async function changeMyPasswordService({
  currentPassword,
  newPassword,
}: ChangeMyPasswordDto) {
  const { data, error } = await HttpInfrastructure.post<boolean>({
    url: SettingsProfileEndPoints.CHANGE_MY_PASSWORD,
    headers: {
      [HeadersConst.CREDENTIAL_BEFORE_AUTH_HEADER]: btoa(currentPassword),
      [HeadersConst.CREDENTIAL_AUTH_HEADER]: btoa(newPassword),
    },
  });

  if (data === true) return true;
  if (data === false) throw new Error(WRONG_CURRENT_PASSWORD_ERROR);
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}
