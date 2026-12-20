// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

// Api
import { useDeleteUserMutation } from '../../api/user-administration.queries';

// Constants
import {
  USER_DELETE_LAST_ADMIN_CODE,
  USER_DELETE_SELF_CODE,
  USER_NOT_FOUND_CODE,
} from '../../lib/catalog.const';

// Styles
import './delete-user-modal.component.scss';

interface DeleteUserModalProps {
  user: { id: number; name: string };
  onClose: () => void;
  // Called after the user is gone (also when it was already gone), so the page can leave a detail that no longer exists.
  onDeleted: () => void;
}

// Confirmation before the soft delete. The backend has the last word: your own account and the last administrator
// answer 409, which is shown here instead of closing the modal.
export const DeleteUserModal = ({ user, onClose, onDeleted }: DeleteUserModalProps) => {
  const [t] = useTranslation('user-administration');
  const deleteUser = useDeleteUserMutation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirm = async () => {
    setErrorMessage(null);
    try {
      await deleteUser.mutateAsync(user.id);
      onDeleted();
    } catch (error) {
      const apiError = error as { code?: string; message?: string };
      if (apiError.code === USER_NOT_FOUND_CODE) onDeleted();
      else if (apiError.code === USER_DELETE_SELF_CODE) setErrorMessage(t('delete.self'));
      else if (apiError.code === USER_DELETE_LAST_ADMIN_CODE)
        setErrorMessage(t('delete.lastAdmin'));
      else setErrorMessage(apiError.message ?? t('delete.genericError'));
    }
  };

  return (
    <ModalComponent
      centered
      open
      footer={null}
      closable={false}
      width={420}
      mask={{ closable: !deleteUser.isPending }}
      onCancel={() => !deleteUser.isPending && onClose()}
    >
      <div className="delete-user">
        <h2 className="delete-user__title">{t('delete.title')}</h2>
        <p className="delete-user__text">{t('delete.message', { name: user.name })}</p>
        {errorMessage && (
          <p className="delete-user__error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="delete-user__actions">
          <ButtonComponent
            color="primary"
            variant="outlined"
            disabled={deleteUser.isPending}
            onClick={onClose}
          >
            {t('delete.cancel')}
          </ButtonComponent>
          <ButtonComponent
            danger
            type="primary"
            loading={deleteUser.isPending}
            onClick={() => void confirm()}
          >
            {t('delete.confirm')}
          </ButtonComponent>
        </div>
      </div>
    </ModalComponent>
  );
};
