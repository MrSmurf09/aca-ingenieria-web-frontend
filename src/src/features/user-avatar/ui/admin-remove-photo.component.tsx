// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { RemovePhotoModalComponent } from './remove-photo-modal.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiTrash2 } from 'react-icons/fi';

// Services
import { useRemoveUserAvatarMutation } from '../api/user-avatar.queries';

// Types
import type { PhotoNotifier } from './profile-photo.component';

interface AdminRemovePhotoComponentProps {
  userId: number;
  onNotify: PhotoNotifier;
}

// Moderation: an administrator removes another user's photo. The caller decides whether to show it (permission and
// whether the user has a photo); the backend enforces the permission anyway.
export const AdminRemovePhotoComponent = ({ userId, onNotify }: AdminRemovePhotoComponentProps) => {
  const [t] = useTranslation('user-avatar');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const removeMutation = useRemoveUserAvatarMutation();

  const handleConfirm = async () => {
    try {
      await removeMutation.mutateAsync(userId);
      onNotify('success', t('adminRemovedMessage'));
    } catch (error) {
      const apiError = error as { description?: string };
      onNotify('error', apiError?.description ?? t('removeErrorMessage'));
    } finally {
      setIsConfirmOpen(false);
    }
  };

  return (
    <>
      <ButtonComponent
        color="danger"
        variant="outlined"
        icon={<FiTrash2 />}
        onClick={() => setIsConfirmOpen(true)}
      >
        {t('adminRemoveButton')}
      </ButtonComponent>
      <RemovePhotoModalComponent
        open={isConfirmOpen}
        message={t('adminRemoveMessage')}
        isPending={removeMutation.isPending}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirm}
      />
    </>
  );
};
