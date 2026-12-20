// Components - shared
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';

// Api
import {
  useDisableMfaMutation,
  useRegenerateRecoveryCodesMutation,
} from '../../api/two-step-verification.queries';

// Components
import { RecoveryCodesPanelComponent } from '../recovery-codes-panel/recovery-codes-panel.component';

// Utils
import {
  getMfaErrorKey,
  normalizeVerificationCode,
  validatePasswordAndCodeSchema,
} from '../../lib/two-step-verification.util';

// Styles
import './mfa-password-code-modal.component.scss';

// Types
import type { MfaErrorKey } from '../../lib/two-step-verification.util';
import type { MfaPasswordCodeModalComponentProps } from './mfa-password-code-modal.component.type';

const FORM_ID = 'mfa-password-code-form';

// Turning the second factor off and replacing the recovery codes both re-ask for the current password plus a code
// (spec AC7). One Idempotency-Key per opening: the backend releases a key whose request failed, so a corrected retry
// reuses it, and a repeated identical submit gets the stored answer instead of running twice. Regenerating continues in
// the same modal with the new codes, shown once like at setup.
export const MfaPasswordCodeModalComponent = ({
  mode,
  onClose,
  onDisabled,
}: MfaPasswordCodeModalComponentProps) => {
  const [t] = useTranslation('two-step-verification');
  const disable = useDisableMfaMutation();
  const regenerate = useRegenerateRecoveryCodesMutation();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [errorKey, setErrorKey] = useState<MfaErrorKey | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const isDisable = mode === 'disable';
  const isBusy = disable.isPending || regenerate.isPending;
  const isShowingCodes = recoveryCodes !== undefined;

  const { values, errors, touched, setFieldValue, setFieldTouched, handleSubmit } = useFormik({
    initialValues: { password: '', code: '' },
    validationSchema: validatePasswordAndCodeSchema,
    onSubmit: async ({ password, code }) => {
      setErrorKey(null);
      const body = { password, code: normalizeVerificationCode(code) };
      try {
        if (isDisable) {
          await disable.mutateAsync({ body, idempotencyKey });
          onDisabled();
          return;
        }
        const answer = await regenerate.mutateAsync({ body, idempotencyKey });
        setRecoveryCodes(answer.recoveryCodes);
      } catch (error) {
        // The backend answers one invalid-code error for a wrong password or a wrong code, so as not to say which failed.
        const key = getMfaErrorKey(error);
        setErrorKey(key === 'invalidCode' ? 'invalidPasswordOrCode' : key);
      }
    },
  });

  const fieldError = (field: 'password' | 'code') =>
    touched[field] && errors[field] ? errors[field] : undefined;

  const footer = isShowingCodes ? (
    <ButtonComponent type="primary" disabled={recoveryCodes !== null && !saved} onClick={onClose}>
      {t('codes.done')}
    </ButtonComponent>
  ) : (
    <>
      <ButtonComponent color="primary" variant="outlined" disabled={isBusy} onClick={onClose}>
        {t('passwordCode.cancel')}
      </ButtonComponent>
      <ButtonComponent
        type="primary"
        htmlType="submit"
        form={FORM_ID}
        loading={isBusy}
        {...(isDisable && { color: 'danger' as const })}
      >
        {t(isDisable ? 'disable.submit' : 'regenerate.submit')}
      </ButtonComponent>
    </>
  );

  const canDismiss = !isShowingCodes && !isBusy;

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t(isShowingCodes ? 'codes.title' : isDisable ? 'disable.title' : 'regenerate.title')}
      footer={footer}
      closable={canDismiss}
      keyboard={canDismiss}
      mask={{ closable: canDismiss }}
      onCancel={() => canDismiss && onClose()}
    >
      {isShowingCodes ? (
        <RecoveryCodesPanelComponent codes={recoveryCodes} saved={saved} onSavedChange={setSaved} />
      ) : (
        <form id={FORM_ID} className="mfa-password-code" onSubmit={handleSubmit} noValidate>
          <p className="mfa-password-code__text">
            {t(isDisable ? 'disable.description' : 'regenerate.description')}
          </p>
          <div className="mfa-password-code__field">
            <label className="mfa-password-code__label" htmlFor="mfa-password-code-password">
              {t('passwordCode.passwordLabel')}
            </label>
            <InputPasswordComponent
              id="mfa-password-code-password"
              height="md"
              value={values.password}
              autoComplete="current-password"
              status={fieldError('password') ? 'error' : ''}
              disabled={isBusy}
              onChange={(event) => setFieldValue('password', event.target.value)}
              onBlur={() => setFieldTouched('password', true)}
            />
            <span className="mfa-password-code__field-error">{fieldError('password')}</span>
          </div>
          <div className="mfa-password-code__field">
            <label className="mfa-password-code__label" htmlFor="mfa-password-code-code">
              {t('passwordCode.codeLabel')}
            </label>
            <InputMainComponent
              id="mfa-password-code-code"
              height="md"
              value={values.code}
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              status={fieldError('code') ? 'error' : ''}
              disabled={isBusy}
              aria-describedby="mfa-password-code-hint"
              onChange={(event) => setFieldValue('code', event.target.value)}
              onBlur={() => setFieldTouched('code', true)}
            />
            <span id="mfa-password-code-hint" className="mfa-password-code__hint">
              {t('passwordCode.codeHint')}
            </span>
            <span className="mfa-password-code__field-error">{fieldError('code')}</span>
          </div>
          {errorKey && (
            <p className="mfa-password-code__error" role="alert">
              {t(`errors.${errorKey}`)}
            </p>
          )}
        </form>
      )}
    </ModalComponent>
  );
};
