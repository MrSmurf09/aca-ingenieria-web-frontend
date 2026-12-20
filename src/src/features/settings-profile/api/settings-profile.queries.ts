// Libraries
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  changeMyPasswordService,
  getMyProfileService,
  updateMyProfileService,
} from './settings-profile.service';

export const settingsProfileQueryKeys = {
  myProfile: ['settings-profile', 'me'] as const,
};

export function useMyProfileQuery(enabled = true) {
  return useQuery({
    queryKey: settingsProfileQueryKeys.myProfile,
    queryFn: async ({ signal }) => getMyProfileService({ signal }),
    enabled,
  });
}

export function useUpdateMyProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyProfileService,
    onSuccess: () => {
      // The navbar reads the same query, so the new name shows there too.
      queryClient.invalidateQueries({ queryKey: settingsProfileQueryKeys.myProfile });
    },
  });
}

export function useChangeMyPasswordMutation() {
  return useMutation({ mutationFn: changeMyPasswordService });
}
