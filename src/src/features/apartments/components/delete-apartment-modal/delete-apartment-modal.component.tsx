// Components
import { ConfirmModalComponent } from '@shared/ui/confirm-modal/confirm-modal.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';

// Api
import { useRemoveApartmentMutation } from '../../api/apartments.queries';

// Types
import type { ApartmentDto } from '../../types';

interface DeleteApartmentModalProps {
  apartment: ApartmentDto;
  onClose: () => void;
}

export const DeleteApartmentModal = ({ apartment, onClose }: DeleteApartmentModalProps) => {
  const [t] = useTranslation('apartments');
  const remove = useRemoveApartmentMutation();
  const notify = useNotify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirm = async () => {
    setErrorMessage(null);
    try {
      await remove.mutateAsync(apartment.id);
      notify.success(t('toast.removed'));
      onClose();
    } catch (error) {
      setErrorMessage(errorText(error, t('form.genericError')));
    }
  };

  return (
    <ConfirmModalComponent
      title={t('delete.title')}
      message={t('delete.message', { tower: apartment.tower, number: apartment.number })}
      confirmLabel={t('delete.confirm')}
      loading={remove.isPending}
      errorMessage={errorMessage}
      onConfirm={() => void confirm()}
      onCancel={onClose}
    />
  );
};
