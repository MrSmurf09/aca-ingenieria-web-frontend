// Components
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCopy, FiEye, FiEyeOff } from 'react-icons/fi';

// Api
import {
  useGenerateTemporaryPasswordMutation,
  useResendActivationMutation,
} from '../../api/user-administration.queries';

// Constants
import { USER_ALREADY_ACTIVE_CODE } from '../../lib/catalog.const';

// Styles
import './invitation-panel.component.scss';

interface InvitationPanelProps {
  userId: number;
  name: string;
  email: string;
  // Right after creating the account the email has just been sent; from the list nothing has been sent now.
  justSent: boolean;
  onDone: () => void;
}

const MASK = '•'.repeat(16);

// What the administrator can do for a pending account: the email with the link is the normal way in; resending it and
// generating a temporary password are the backups. The password lives only in this component's state.
export const InvitationPanel = ({
  userId,
  name,
  email,
  justSent,
  onDone,
}: InvitationPanelProps) => {
  const [t] = useTranslation('user-administration');
  const resend = useResendActivationMutation();
  const generate = useGenerateTemporaryPasswordMutation();
  const [wasResent, setWasResent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const isBusy = resend.isPending || generate.isPending;

  const describe = (error: unknown): string => {
    const apiError = error as { code?: string; message?: string };
    return apiError.code === USER_ALREADY_ACTIVE_CODE
      ? t('invitation.alreadyActive')
      : (apiError.message ?? t('invitation.genericError'));
  };

  // A new key per click: each resend must send an email, and the button is disabled while one is in flight.
  const handleResend = async () => {
    setMessage(null);
    try {
      await resend.mutateAsync({ id: userId, idempotencyKey: crypto.randomUUID() });
      setWasResent(true);
      setTemporaryPassword(null);
    } catch (error) {
      setMessage(describe(error));
    }
  };

  const handleGenerate = async () => {
    setMessage(null);
    try {
      const answer = await generate.mutateAsync({
        id: userId,
        idempotencyKey: crypto.randomUUID(),
      });
      setTemporaryPassword(answer.temporaryPassword);
      setIsPasswordVisible(false);
      setIsCopied(false);
    } catch (error) {
      setMessage(describe(error));
    }
  };

  const copyPassword = async () => {
    if (!temporaryPassword) return;
    await navigator.clipboard.writeText(temporaryPassword);
    setIsCopied(true);
  };

  return (
    <div className="invitation-panel">
      <p className="invitation-panel__text">
        {justSent
          ? t('invitation.sentText', { email })
          : t('invitation.pendingText', { name, email })}
      </p>
      {!temporaryPassword && <p className="invitation-panel__hint">{t('invitation.linkHint')}</p>}

      {temporaryPassword ? (
        <>
          <p className="invitation-panel__text">{t('invitation.passwordHint')}</p>
          <div className="invitation-panel__password">
            <code className="invitation-panel__password-value" data-testid="temporary-password">
              {isPasswordVisible ? temporaryPassword : MASK}
            </code>
            <ButtonComponent
              color="primary"
              variant="outlined"
              size="small"
              icon={isPasswordVisible ? <FiEyeOff /> : <FiEye />}
              aria-label={t(
                isPasswordVisible ? 'invitation.hidePassword' : 'invitation.showPassword'
              )}
              onClick={() => setIsPasswordVisible((visible) => !visible)}
            />
            <ButtonComponent
              color="primary"
              variant="outlined"
              size="small"
              icon={<FiCopy />}
              aria-label={t('invitation.copyPassword')}
              onClick={() => void copyPassword()}
            />
          </div>
          <span className="invitation-panel__status" role="status">
            {isCopied ? t('invitation.copied') : ''}
          </span>
        </>
      ) : (
        <div className="invitation-panel__backup">
          <ButtonComponent
            color="primary"
            variant="outlined"
            loading={resend.isPending}
            disabled={isBusy}
            onClick={() => void handleResend()}
          >
            {t('invitation.resend')}
          </ButtonComponent>
          <ButtonComponent
            color="primary"
            variant="text"
            loading={generate.isPending}
            disabled={isBusy}
            onClick={() => void handleGenerate()}
          >
            {t('invitation.generatePassword')}
          </ButtonComponent>
          <span className="invitation-panel__status" role="status">
            {wasResent ? t('invitation.resent', { email }) : ''}
          </span>
        </div>
      )}
      {message && (
        <p className="invitation-panel__error" role="alert">
          {message}
        </p>
      )}
      <div className="invitation-panel__actions">
        <ButtonComponent type="primary" onClick={onDone}>
          {t('invitation.done')}
        </ButtonComponent>
      </div>
    </div>
  );
};
