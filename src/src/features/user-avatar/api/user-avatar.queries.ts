// Libraries
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Features
import { settingsProfileQueryKeys } from '@features/settings-profile';
import { userAdministrationQueryKeys } from '@features/user-administration';

// Services
import {
  getUserAvatarService,
  removeMyAvatarService,
  removeUserAvatarService,
  setMyAvatarService,
} from './user-avatar.service';

export const userAvatarQueryKeys = {
  all: ['user-avatar'] as const,
  // The file id is part of the key: a replaced photo has a new id, so it is requested again and the old one just ages out.
  photo: (userId: number, avatarFileId: number) => ['user-avatar', userId, avatarFileId] as const,
};

export function useAvatarBlobQuery(userId: number, avatarFileId: number | null | undefined) {
  return useQuery({
    queryKey: userAvatarQueryKeys.photo(userId, avatarFileId ?? 0),
    queryFn: async ({ signal }) => getUserAvatarService(userId, { signal }),
    enabled: avatarFileId != null,
    staleTime: Infinity,
    retry: false,
  });
}

// The profile (navbar, settings) and the admin lists carry `avatarFileId`, so they refresh after any change.
function useRefreshAfterAvatarChange() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: settingsProfileQueryKeys.myProfile }),
      queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.all }),
    ]);
  };
}

export function useSetMyAvatarMutation() {
  const refresh = useRefreshAfterAvatarChange();
  return useMutation({
    mutationFn: ({ image, fileName }: { image: Blob; fileName: string }) =>
      setMyAvatarService(image, fileName),
    onSuccess: refresh,
  });
}

export function useRemoveMyAvatarMutation() {
  const refresh = useRefreshAfterAvatarChange();
  return useMutation({ mutationFn: removeMyAvatarService, onSuccess: refresh });
}

export function useRemoveUserAvatarMutation() {
  const refresh = useRefreshAfterAvatarChange();
  return useMutation({ mutationFn: removeUserAvatarService, onSuccess: refresh });
}
