// Components
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { InvitationPanel } from '../invitation-panel/invitation-panel.component';

// Libraries
import { useTranslation } from 'react-i18next';

interface InvitationModalProps {
  user: { id: number; name: string; email: string };
  onClose: () => void;
}

// The backups for an account that has not been activated yet, opened from the users list.
export const InvitationModal = ({ user, onClose }: InvitationModalProps) => {
  const [t] = useTranslation('user-administration');

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t('invitation.title')}
      footer={null}
      onCancel={onClose}
    >
      <InvitationPanel
        userId={user.id}
        name={user.name}
        email={user.email}
        justSent={false}
        onDone={onClose}
      />
    </ModalComponent>
  );
};
