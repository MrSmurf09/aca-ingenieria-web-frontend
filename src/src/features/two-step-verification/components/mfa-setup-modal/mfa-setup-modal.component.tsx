// Components - shared
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { QrCodeComponent } from '@shared/ui/qr-code/qr-code.component';

// Libraries
import { Fragment, useEffect, useRef, useState } from 'react';
import { useFormik } from 'formik';
import type { InputRef } from 'antd';
import { useTranslation } from 'react-i18next';
import { FiCopy } from 'react-icons/fi';

// Api
import {
  useConfirmMfaMutation,
  useSetupMfaMutation,
} from '../../api/two-step-verification.queries';

// Components
import { RecoveryCodesPanelComponent } from '../recovery-codes-panel/recovery-codes-panel.component';

// Const
import { MFA_CODE_LENGTH, MFA_NO_SETUP_CODE } from '../../lib/two-step-verification.const';

// Utils
import {
  formatSecretKey,
  getMfaErrorKey,
  validateConfirmCodeSchema,
  validateSetupPasswordSchema,
} from '../../lib/two-step-verification.util';

// Styles
import './mfa-setup-modal.component.scss';

// Types
import type { MfaErrorKey } from '../../lib/two-step-verification.util';
import type { MfaSetupModalComponentProps, MfaSetupStep } from './mfa-setup-modal.component.type';

const STEPS: MfaSetupStep[] = ['password', 'qr', 'confirm', 'codes'];
const PASSWORD_FORM_ID = 'mfa-setup-password-form';
const CONFIRM_FORM_ID = 'mfa-setup-confirm-form';
// Only an `otpauth://` link is offered to a password manager; anything else the backend might send is not linked.
const OTPAUTH_PREFIX = 'otpauth://';

// Four steps in one modal (spec AC1, AC6): the account password (nothing is sent before it), the QR and the text key,
// the code that proves the app works, and the recovery codes shown once. The password lives only in the form state of
// the first step and is emptied after every submit, success or failure; the key and the codes live only in this
// component's state and the mutations' (`gcTime: 0`); the parent unmounts the modal on close, which drops them. One
// Idempotency-Key per attempt: a corrected retry after a wrong password reuses it (the backend releases a failed key),
// and "start again" takes a new one because a replay of the old key would answer without the secret.
export const MfaSetupModalComponent = ({ onClose }: MfaSetupModalComponentProps) => {
  const [t] = useTranslation('two-step-verification');
  const setup = useSetupMfaMutation();
  const confirm = useConfirmMfaMutation();
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  // The confirmation is another request: the backend refuses a key that was already used with a different one (422).
  const [confirmIdempotencyKey, setConfirmIdempotencyKey] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState<MfaSetupStep>('password');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [isKeyCopied, setIsKeyCopied] = useState(false);
  const [passwordError, setPasswordError] = useState<MfaErrorKey | null>(null);
  const [confirmError, setConfirmError] = useState<MfaErrorKey | null>(null);
  const { reset: resetSetup } = setup;
  const passwordRef = useRef<InputRef>(null);

  // The password step opens with the cursor in its field, and comes back to it after "start again". Done here and not
  // with `autoFocus` because the modal moves the focus to its own panel while it opens.
  useEffect(() => {
    if (step !== 'password') return undefined;
    const timer = setTimeout(() => passwordRef.current?.focus(), 0);
    return () => clearTimeout(timer);
  }, [step]);

  // Asks for the password again: it was not kept, and the old key would only replay an answer with no secret.
  const startAgain = (reason: MfaErrorKey | null = null) => {
    setIdempotencyKey(crypto.randomUUID());
    setConfirmIdempotencyKey(crypto.randomUUID());
    setIsKeyCopied(false);
    setConfirmError(null);
    setPasswordError(reason);
    setStep('password');
    resetSetup();
  };

  const passwordFormik = useFormik({
    initialValues: { password: '' },
    validationSchema: validateSetupPasswordSchema,
    onSubmit: async ({ password }, { resetForm }) => {
      setPasswordError(null);
      try {
        await setup.mutateAsync({ password, idempotencyKey });
        setStep('qr');
      } catch (error) {
        // The backend answers one error for a wrong password; it is shown as the generic "password or code" message.
        const key = getMfaErrorKey(error);
        setPasswordError(key === 'invalidCode' ? 'invalidPasswordOrCode' : key);
      } finally {
        // A retry is a fresh typing; the password is never kept after it was sent.
        resetForm();
      }
    },
  });

  const formik = useFormik({
    initialValues: { code: '' },
    validationSchema: validateConfirmCodeSchema,
    onSubmit: async ({ code }) => {
      setConfirmError(null);
      try {
        const answer = await confirm.mutateAsync({
          body: { code },
          idempotencyKey: confirmIdempotencyKey,
        });
        setRecoveryCodes(answer.recoveryCodes);
        setStep('codes');
      } catch (error) {
        const key = getMfaErrorKey(error);
        setConfirmError(key);
        if ((error as { code?: string } | null)?.code === MFA_NO_SETUP_CODE) startAgain(key);
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched, handleSubmit } = formik;

  const secret = setup.data?.secret ?? null;
  const otpauthUri = setup.data?.otpauthUri ?? null;
  const isReady = Boolean(secret && otpauthUri);
  const isReplay = setup.isSuccess && !isReady;
  const isBusy = confirm.isPending || setup.isPending;
  const isOnCodes = step === 'codes';
  const canDismiss = !isOnCodes && !isBusy;
  const passwordFieldError =
    passwordFormik.touched.password && passwordFormik.errors.password
      ? passwordFormik.errors.password
      : undefined;
  const codeError = touched.code && errors.code ? errors.code : undefined;

  const copyKey = async () => {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setIsKeyCopied(true);
  };

  const renderPasswordStep = () => (
    <form
      id={PASSWORD_FORM_ID}
      className="mfa-setup__confirm"
      onSubmit={passwordFormik.handleSubmit}
      noValidate
    >
      <p className="mfa-setup__text">{t('setup.password.description')}</p>
      <div className="mfa-setup__field">
        <label className="mfa-setup__label" htmlFor="mfa-setup-password">
          {t('setup.password.label')}
        </label>
        <InputPasswordComponent
          id="mfa-setup-password"
          height="md"
          ref={passwordRef}
          value={passwordFormik.values.password}
          autoComplete="current-password"
          status={passwordFieldError || passwordError ? 'error' : ''}
          readOnly={isBusy}
          onChange={(event) => passwordFormik.setFieldValue('password', event.target.value)}
          onBlur={() => passwordFormik.setFieldTouched('password', true)}
        />
        <span className="mfa-setup__field-error">{passwordFieldError}</span>
      </div>
      {passwordError && (
        <p className="mfa-setup__error" role="alert">
          {t(`errors.${passwordError}`)}
        </p>
      )}
    </form>
  );

  const renderQrStep = () => {
    if (isReplay) {
      return (
        <div className="mfa-setup__notice">
          <p className="mfa-setup__text">{t('setup.replayNotice')}</p>
          <ButtonComponent color="primary" variant="outlined" onClick={() => startAgain()}>
            {t('setup.startAgain')}
          </ButtonComponent>
        </div>
      );
    }
    if (!secret || !otpauthUri) return null;
    return (
      <div className="mfa-setup__qr-step">
        <p className="mfa-setup__text">{t('setup.qrDescription')}</p>
        <QrCodeComponent
          className="mfa-setup__qr"
          value={otpauthUri}
          label={t('setup.qrLabel')}
          size={192}
        />
        <div className="mfa-setup__key">
          <span className="mfa-setup__key-label">{t('setup.keyLabel')}</span>
          <div className="mfa-setup__key-row">
            <code className="mfa-setup__key-value">{formatSecretKey(secret)}</code>
            <ButtonComponent
              color="primary"
              variant="outlined"
              size="small"
              icon={<FiCopy />}
              aria-label={t('setup.copyKey')}
              onClick={() => void copyKey()}
            />
          </div>
          <span className="mfa-setup__copied" role="status">
            {isKeyCopied ? t('setup.copied') : ''}
          </span>
          {otpauthUri.startsWith(OTPAUTH_PREFIX) && (
            <a className="mfa-setup__link" href={otpauthUri}>
              {t('setup.openLink')}
            </a>
          )}
        </div>
      </div>
    );
  };

  const renderConfirmStep = () => (
    <form id={CONFIRM_FORM_ID} className="mfa-setup__confirm" onSubmit={handleSubmit} noValidate>
      <p className="mfa-setup__text">{t('setup.confirmDescription')}</p>
      <div className="mfa-setup__field">
        <label className="mfa-setup__label" htmlFor="mfa-setup-code">
          {t('setup.codeLabel')}
        </label>
        <InputMainComponent
          id="mfa-setup-code"
          height="md"
          value={values.code}
          inputMode="numeric"
          autoComplete="one-time-code"
          spellCheck={false}
          status={codeError || confirmError ? 'error' : ''}
          disabled={isBusy}
          onChange={(event) =>
            setFieldValue('code', event.target.value.replace(/\D/g, '').slice(0, MFA_CODE_LENGTH))
          }
          onBlur={() => setFieldTouched('code', true)}
        />
        <span className="mfa-setup__field-error">{codeError}</span>
      </div>
      {confirmError && (
        <p className="mfa-setup__error" role="alert">
          {t(`errors.${confirmError}`)}
        </p>
      )}
    </form>
  );

  // Each step's footer has its own `key`, so a button never inherits the loading state of the previous step's one.
  const footer = () => {
    if (step === 'password') {
      return (
        <Fragment key={step}>
          <ButtonComponent color="primary" variant="outlined" disabled={isBusy} onClick={onClose}>
            {t('setup.cancel')}
          </ButtonComponent>
          <ButtonComponent
            type="primary"
            htmlType="submit"
            form={PASSWORD_FORM_ID}
            loading={setup.isPending}
          >
            {t('setup.password.submit')}
          </ButtonComponent>
        </Fragment>
      );
    }
    if (step === 'qr') {
      return (
        <Fragment key={step}>
          <ButtonComponent color="primary" variant="outlined" onClick={onClose}>
            {t('setup.cancel')}
          </ButtonComponent>
          <ButtonComponent type="primary" disabled={!isReady} onClick={() => setStep('confirm')}>
            {t('setup.next')}
          </ButtonComponent>
        </Fragment>
      );
    }
    if (step === 'confirm') {
      return (
        <Fragment key={step}>
          <ButtonComponent
            color="primary"
            variant="outlined"
            disabled={isBusy}
            onClick={() => setStep('qr')}
          >
            {t('setup.back')}
          </ButtonComponent>
          <ButtonComponent type="primary" htmlType="submit" form={CONFIRM_FORM_ID} loading={isBusy}>
            {t('setup.confirmButton')}
          </ButtonComponent>
        </Fragment>
      );
    }
    return (
      <ButtonComponent
        key={step}
        type="primary"
        disabled={recoveryCodes !== null && !saved}
        onClick={onClose}
      >
        {t('codes.done')}
      </ButtonComponent>
    );
  };

  const stepTitles: Record<MfaSetupStep, string> = {
    password: t('setup.password.title'),
    qr: t('setup.qrTitle'),
    confirm: t('setup.confirmTitle'),
    codes: t('codes.title'),
  };
  const stepTitle = stepTitles[step];

  return (
    <ModalComponent
      centered
      open
      width={520}
      title={t('setup.title')}
      footer={footer()}
      closable={canDismiss}
      keyboard={canDismiss}
      mask={{ closable: canDismiss }}
      // The panel takes the focus while it opens; once it is open the cursor goes back to the password field.
      afterOpenChange={(open) => open && step === 'password' && passwordRef.current?.focus()}
      onCancel={() => canDismiss && onClose()}
    >
      <div className="mfa-setup">
        <p className="mfa-setup__step">
          {t('setup.step', { current: STEPS.indexOf(step) + 1, total: STEPS.length })}
        </p>
        <h3 className="mfa-setup__step-title">{stepTitle}</h3>
        {step === 'password' && renderPasswordStep()}
        {step === 'qr' && renderQrStep()}
        {step === 'confirm' && renderConfirmStep()}
        {step === 'codes' && (
          <RecoveryCodesPanelComponent
            codes={recoveryCodes}
            saved={saved}
            onSavedChange={setSaved}
          />
        )}
      </div>
    </ModalComponent>
  );
};
