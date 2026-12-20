// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { RemovePhotoModalComponent } from './remove-photo-modal.component';
import { UserAvatarComponent } from './user-avatar.component';

// Libraries
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCamera, FiTrash2 } from 'react-icons/fi';

// Services
import { useRemoveMyAvatarMutation, useSetMyAvatarMutation } from '../api/user-avatar.queries';

// Utils
import {
  AVATAR_ACCEPTED_TYPES,
  AvatarImageError,
  prepareAvatarImage,
} from '../lib/prepare-avatar-image';

// Styles
import './profile-photo.component.scss';

export type PhotoNotifier = (type: 'success' | 'error', description: string) => void;

interface ProfilePhotoComponentProps {
  userId: number;
  name: string;
  avatarFileId: number | null | undefined;
  onNotify: PhotoNotifier;
}

// The caller's own photo in /settings: pick, replace and remove. The file is validated and cropped in the browser
// before the upload, so a wrong file never makes a request.
export const ProfilePhotoComponent = ({
  userId,
  name,
  avatarFileId,
  onNotify,
}: ProfilePhotoComponentProps) => {
  const [t] = useTranslation('user-avatar');
  const inputRef = useRef<HTMLInputElement>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const setMutation = useSetMyAvatarMutation();
  const removeMutation = useRemoveMyAvatarMutation();
  const hasPhoto = avatarFileId != null;
  const isBusy = setMutation.isPending || removeMutation.isPending;

  const handlePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so picking the same file again still fires a change.
    event.target.value = '';
    if (!file) return;
    try {
      const image = await prepareAvatarImage(file);
      const fileName = image.type === 'image/webp' ? 'avatar.webp' : 'avatar.png';
      await setMutation.mutateAsync({ image, fileName });
      onNotify('success', t('updatedMessage'));
    } catch (error) {
      if (error instanceof AvatarImageError) {
        onNotify('error', t(`problems.${error.problem}`));
        return;
      }
      const apiError = error as { description?: string };
      onNotify('error', apiError?.description ?? t('uploadErrorMessage'));
    }
  };

  const handleRemove = async () => {
    try {
      await removeMutation.mutateAsync();
      onNotify('success', t('removedMessage'));
    } catch (error) {
      const apiError = error as { description?: string };
      onNotify('error', apiError?.description ?? t('removeErrorMessage'));
    } finally {
      setIsConfirmOpen(false);
    }
  };

  return (
    <div className="profile-photo">
      <UserAvatarComponent userId={userId} avatarFileId={avatarFileId} name={name} size={80} />
      <div className="profile-photo__actions">
        <ButtonComponent
          color="primary"
          variant="outlined"
          icon={<FiCamera />}
          loading={setMutation.isPending}
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
        >
          {hasPhoto ? t('changeButton') : t('addButton')}
        </ButtonComponent>
        {hasPhoto && (
          <ButtonComponent
            color="danger"
            variant="outlined"
            icon={<FiTrash2 />}
            disabled={isBusy}
            onClick={() => setIsConfirmOpen(true)}
          >
            {t('removeButton')}
          </ButtonComponent>
        )}
      </div>
      <span className="profile-photo__hint">{t('hint')}</span>
      <input
        ref={inputRef}
        className="profile-photo__input"
        type="file"
        hidden
        accept={AVATAR_ACCEPTED_TYPES.join(',')}
        aria-label={t('chooseLabel')}
        onChange={handlePick}
      />
      <RemovePhotoModalComponent
        open={isConfirmOpen}
        message={t('confirmRemoveMessage')}
        isPending={removeMutation.isPending}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleRemove}
      />
    </div>
  );
};
