// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './confirm-modal.component.scss';

interface ConfirmModalComponentProps {
  title: string;
  // What will happen, in plain words ("Se cancelará la visita de Carlos").
  message: string;
  confirmLabel: string;
  // The destructive confirm button is red.
  danger?: boolean;
  loading?: boolean;
  // Why it failed, shown inside the dialog so the person can retry or back out.
  errorMessage?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

// Mount it only while it is needed. It cannot be dismissed while the action runs.
export const ConfirmModalComponent = ({
  title,
  message,
  confirmLabel,
  danger = true,
  loading = false,
  errorMessage = null,
  onConfirm,
  onCancel,
}: ConfirmModalComponentProps) => {
  const [t] = useTranslation('common');

  return (
    <ModalComponent
      centered
      open
      width={420}
      title={title}
      footer={null}
      mask={{ closable: !loading }}
      onCancel={() => !loading && onCancel()}
    >
      <div className="flex flex-col gap-4">
        <p>{message}</p>
        {errorMessage && (
          <p className="confirm-modal__error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <ButtonComponent color="primary" variant="outlined" disabled={loading} onClick={onCancel}>
            {t('confirm.back')}
          </ButtonComponent>
          <ButtonComponent danger={danger} type="primary" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </ButtonComponent>
        </div>
      </div>
    </ModalComponent>
  );
};
