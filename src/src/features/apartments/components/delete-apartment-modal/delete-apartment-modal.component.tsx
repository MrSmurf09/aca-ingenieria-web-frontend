// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirm = async () => {
    setErrorMessage(null);
    try {
      await remove.mutateAsync(apartment.id);
      onClose();
    } catch (error) {
      setErrorMessage((error as { message?: string }).message ?? t('form.genericError'));
    }
  };

  return (
    <ModalComponent
      centered
      open
      width={420}
      title={t('delete.title')}
      footer={null}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4">
        <p>{t('delete.message', { tower: apartment.tower, number: apartment.number })}</p>
        {errorMessage && (
          <p className="apartments__field-error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <ButtonComponent color="primary" variant="outlined" onClick={onClose}>
            {t('form.cancel')}
          </ButtonComponent>
          <ButtonComponent
            danger
            type="primary"
            loading={remove.isPending}
            onClick={() => void confirm()}
          >
            {t('delete.confirm')}
          </ButtonComponent>
        </div>
      </div>
    </ModalComponent>
  );
};
