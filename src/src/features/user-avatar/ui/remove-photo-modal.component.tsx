// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './remove-photo-modal.component.scss';

interface RemovePhotoModalComponentProps {
  open: boolean;
  message: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

// Asks before a photo is removed (the user's own, or another user's from the admin screen).
export const RemovePhotoModalComponent = ({
  open,
  message,
  isPending,
  onCancel,
  onConfirm,
}: RemovePhotoModalComponentProps) => {
  const [t] = useTranslation('user-avatar');

  return (
    <ModalComponent
      centered
      open={open}
      footer={null}
      closable={false}
      width={420}
      mask={{ closable: !isPending }}
      onCancel={() => !isPending && onCancel()}
    >
      <div className="remove-photo-modal">
        <p className="remove-photo-modal__text">{message}</p>
        <div className="remove-photo-modal__actions">
          <ButtonComponent
            color="primary"
            variant="outlined"
            disabled={isPending}
            onClick={onCancel}
          >
            {t('cancelButton')}
          </ButtonComponent>
          <ButtonComponent type="primary" loading={isPending} onClick={onConfirm}>
            {t('confirmButton')}
          </ButtonComponent>
        </div>
      </div>
    </ModalComponent>
  );
};
