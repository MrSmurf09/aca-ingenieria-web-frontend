// Components - shared
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';

// Libraries
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FormEvent } from 'react';
import type { InputRef } from 'antd';

// Api
import { useVerifyMfaMutation } from '../../api/authentication.queries';

// Messages
import { INVALID_MFA_CODE_ERROR } from '../../lib/authentication.messages.const';

// Utils
import {
  APP_CODE_LENGTH,
  RECOVERY_CODE_LENGTH,
  isMfaCodeComplete,
  maskMfaCode,
} from '../../lib/authentication.util';
import { hasErrorStatus } from '@shared/lib/models/aggregates/error-external-app.util';

// Styles
import './mfa-challenge.component.scss';

// Types
import type { MfaChallengeComponentProps } from './mfa-challenge.component.type';
import type { MfaCodeMode } from '../../types';

const CODE_FIELD_ID = 'mfa-challenge-code';
const DESCRIPTION_ID = 'mfa-challenge-description';
const ERROR_ID = 'mfa-challenge-error';

// The second step of a sign-in (spec AC1-AC3): one field that takes the app code or a recovery code. The six-digit
// code submits by itself like the recovery OTP screen; a recovery code is sent with the button. A wrong code keeps the
// step open with the field focused; a gone challenge (401) and the back button hand control to the page.
export const MfaChallengeComponent = ({
  challengeToken,
  persistSession = true,
  onVerified,
  onExpired,
  onBack,
}: MfaChallengeComponentProps) => {
  const [t] = useTranslation('authentication');
  const verify = useVerifyMfaMutation();
  const inputRef = useRef<InputRef>(null);
  const [mode, setMode] = useState<MfaCodeMode>('app');
  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isRecovery = mode === 'recovery';

  // The field is focused when the step opens and when the kind of code changes, so a screen reader lands on it.
  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  const submit = async (value: string) => {
    if (verify.isPending || !isMfaCodeComplete(mode, value)) return;
    setErrorMessage(null);
    let session;
    try {
      session = await verify.mutateAsync({ body: { challengeToken, code: value }, persistSession });
    } catch (error) {
      if (hasErrorStatus(error, 401)) {
        onExpired();
        return;
      }
      setCode('');
      setErrorMessage(describeError(error, t));
      inputRef.current?.focus();
      return;
    }
    await onVerified(session);
  };

  const handleChange = (rawValue: string) => {
    const value = maskMfaCode(mode, rawValue);
    setCode(value);
    if (errorMessage) setErrorMessage(null);
    if (!isRecovery && value.length === APP_CODE_LENGTH) void submit(value);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(code);
  };

  const switchMode = () => {
    setMode(isRecovery ? 'app' : 'recovery');
    setCode('');
    setErrorMessage(null);
  };

  return (
    <form className="mfa-challenge" onSubmit={handleSubmit} noValidate>
      <div className="mfa-challenge__titles">
        <h1 className="mfa-challenge__title">{t('login.mfa.title')}</h1>
        <p id={DESCRIPTION_ID} className="mfa-challenge__description">
          {t(isRecovery ? 'login.mfa.descriptionRecovery' : 'login.mfa.descriptionApp')}
        </p>
      </div>
      <div className="mfa-challenge__field">
        <label className="mfa-challenge__label" htmlFor={CODE_FIELD_ID}>
          {t(isRecovery ? 'login.mfa.recoveryCodeLabel' : 'login.mfa.appCodeLabel')}
        </label>
        <InputMainComponent
          id={CODE_FIELD_ID}
          ref={inputRef}
          height="lg"
          value={code}
          inputMode={isRecovery ? 'text' : 'numeric'}
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={isRecovery ? RECOVERY_CODE_LENGTH + 1 : APP_CODE_LENGTH}
          status={errorMessage ? 'error' : ''}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? `${DESCRIPTION_ID} ${ERROR_ID}` : DESCRIPTION_ID}
          onChange={(event) => handleChange(event.target.value)}
        />
        {errorMessage && (
          <span id={ERROR_ID} className="mfa-challenge__error" role="alert">
            {errorMessage}
          </span>
        )}
      </div>
      <ButtonComponent
        height="lg"
        type="primary"
        htmlType="submit"
        className="mfa-challenge__submit"
        loading={verify.isPending}
        disabled={!isMfaCodeComplete(mode, code)}
      >
        {t('login.mfa.submitButton')}
      </ButtonComponent>
      <div className="mfa-challenge__links">
        <ButtonComponent type="link" className="mfa-challenge__link" onClick={switchMode}>
          {t(isRecovery ? 'login.mfa.useApp' : 'login.mfa.useRecovery')}
        </ButtonComponent>
        <ButtonComponent
          type="link"
          className="mfa-challenge__link"
          disabled={verify.isPending}
          onClick={onBack}
        >
          {t('login.mfa.backButton')}
        </ButtonComponent>
      </div>
    </form>
  );
};

// Wrong code and throttle/lockout get their own translated text; anything else is the generic one (the backend's
// own message could reveal which factor matched, so it is not shown).
function describeError(error: unknown, t: (key: string) => string): string {
  if ((error as { message?: string } | null)?.message === INVALID_MFA_CODE_ERROR) {
    return t('login.mfa.invalidCodeError');
  }
  if (hasErrorStatus(error, 429)) return t('login.mfa.tooManyAttempts');
  return t('login.mfa.genericError');
}
