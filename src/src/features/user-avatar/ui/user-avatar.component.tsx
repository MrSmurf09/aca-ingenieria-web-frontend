// Components
import { AvatarComponent } from '@shared/ui/avatar/avatar.component';

// Utils
import { useAvatarUrl } from '../lib/use-avatar-url';

// Types
import type { AvatarComponentProps } from '@shared/ui/avatar/avatar.component.type';

interface UserAvatarComponentProps extends Omit<AvatarComponentProps, 'src'> {
  userId: number;
  avatarFileId: number | null | undefined;
}

// The avatar of a user with their photo: fetches it (cached by user and photo) and falls back to the initials.
export const UserAvatarComponent = ({
  userId,
  avatarFileId,
  ...avatarProps
}: UserAvatarComponentProps) => {
  const src = useAvatarUrl(userId, avatarFileId);
  return <AvatarComponent {...avatarProps} src={src} />;
};
