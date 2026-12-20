// Libraries
import { useEffect, useMemo } from 'react';

// Services
import { useAvatarBlobQuery } from '../api/user-avatar.queries';

// An object URL for the user's photo, or undefined while it loads, when the user has none, or when it failed (the
// avatar then shows the initials). The URL is revoked when the photo changes or the component unmounts, so a long
// session does not keep every photo it ever showed in memory.
export function useAvatarUrl(
  userId: number,
  avatarFileId: number | null | undefined
): string | undefined {
  const { data } = useAvatarBlobQuery(userId, avatarFileId);
  const url = useMemo(() => (data ? URL.createObjectURL(data) : undefined), [data]);

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url]
  );

  return avatarFileId == null ? undefined : url;
}
