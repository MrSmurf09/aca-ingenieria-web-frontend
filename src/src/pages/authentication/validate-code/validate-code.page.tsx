// Assets
import { SharedIcons } from '@assets/index';

// Components - shared
import { LogoComponent } from '@shared/ui/logo/logo.component';
import { SuccessBadgeComponent } from '@shared/ui/success-badge/success-badge.component';
import { useNavigateWithTransition } from '@shared/lib/hooks/view-transition.hooks';
import { ButtonComponent } from '@shared/ui/button/button.component';

import { AuthArtComponent } from '@shared/ui/auth-art/auth-art.component';

// Libraries
import { useFormik } from 'formik';
import { Input, Progress } from 'antd';
import type { GetRef } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useImmer } from 'use-immer';
import { useTranslation } from 'react-i18next';

// Features
import {
  getCredentialIdAuthenticationService,
  getEmailAuthenticationService,
  INVALID_CODE_ERROR,
  isMfaRequired,
  MfaChallengeComponent,
  setStateAuthenticationReducer,
  validateCodeAuthenticationService,
  validateCodeSchema,
  setCredentialIdAuthenticationService,
  validateEmailAuthenticationService,
} from '@features/authentication';
import type { LoginResponseDto } from '@features/authentication';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './validate-code.page.scss';
import varStyles from '@/shared/styles/variables.module.scss';

// Types
import type { ValidateCodeState } from './validate-code.page.type';

// How long the green confirmation stays on screen before moving on, and how long a wrong code is shaken.
const SUCCESS_PAUSE_MS = 900;
const ERROR_SHAKE_MS = 550;

type CodePhase = 'idle' | 'checking' | 'success' | 'error';

export const ValidateCodePage = () => {
  const navigate = useNavigate();
  const navigateWithTransition = useNavigateWithTransition();
  const dispatch = useDispatch();
  const [t] = useTranslation('authentication');
  // Set when the account has a second factor: the recovery continues only after that code too. Component state only.
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  // What the boxes show: pulsing while the code is checked, green when accepted, shaken when wrong.
  const [phase, setPhase] = useState<CodePhase>('idle');
  const otpRef = useRef<GetRef<typeof Input.OTP>>(null);

  const { errors, touched, resetForm, setFieldValue, setFieldTouched, values } = useFormik({
    initialValues: {
      code: [],
    },
    initialErrors: {
      code: '',
    },
    onSubmit: () => {},
    validationSchema: validateCodeSchema,
  });

  const INITIAL_STATE: ValidateCodeState = {
    error: '',
    isTimeUp: false,
    timeLeft: 1 * 60,
    progressPercent: 0,
    statusProgress: 'normal',
    timeInitial: 1 * 60,
  };
  const [state, setState] = useImmer(INITIAL_STATE);
  const { error, isTimeUp, timeLeft, progressPercent, statusProgress, timeInitial } = state;

  useEffect(() => {
    setState((draft) => {
      draft.progressPercent = Math.floor((timeLeft / timeInitial) * 100);
    });
  }, [timeLeft, timeInitial, setState]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setState((draft) => {
        draft.timeLeft = timeLeft - 1;
      });
    }, 1000);
    if (timeLeft === 0) {
      clearInterval(intervalId);
      setState((draft) => {
        draft.isTimeUp = true;
        draft.statusProgress = 'exception';
      });
    }
    return () => {
      clearInterval(intervalId);
    };
  }, [timeLeft, setState]);

  const resendCode = async () => {
    try {
      resetForm();
      setState((draft) => {
        draft.error = '';
        draft.timeLeft = timeInitial;
        draft.progressPercent = 100;
        draft.isTimeUp = false;
        draft.statusProgress = 'normal';
      });
      const resEmail = getEmailAuthenticationService();
      if (resEmail) {
        // Each request issues a new ticket: keep it, the one from the first request expires with its code.
        const { credential } = await validateEmailAuthenticationService({ email: resEmail });
        setCredentialIdAuthenticationService(credential);
      }
    } catch (error) {
      const apiError = error as { message?: string; description?: string };
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'error',
          ...(apiError?.message !== undefined && { message: apiError.message }),
          ...(apiError?.description !== undefined && { description: apiError.description }),
        })
      );
    }
  };

  // Kept in memory only; the new-password screen sends it as the Bearer token of the reset.
  const continueToNewPassword = (session: LoginResponseDto) => {
    dispatch(setStateAuthenticationReducer('recoveryToken', session.token));
    navigateWithTransition('/newPassword', { replace: true });
  };

  const backToEmailCode = () => {
    setChallengeToken(null);
    resetForm();
  };

  // The email code was already used, so a gone challenge means starting the recovery again.
  const restartRecovery = () => {
    dispatch(
      setStateUiReducer('notificationAlert', {
        type: 'error',
        description: t('login.mfa.expiredError'),
      })
    );
    navigate('/passwordRecovery', { replace: true });
  };

  const processValidateCode = async (code: string) => {
    try {
      if (isTimeUp) {
        setState((draft) => {
          draft.error = t('validateCode.codeExpiredError');
        });
        return;
      }
      const credentialIdentifier = getCredentialIdAuthenticationService();
      if (!credentialIdentifier) {
        // The flow lost its first step (e.g. storage cleared): start it again instead of a dead end.
        navigate('/passwordRecovery', { replace: true });
        return;
      }
      setPhase('checking');
      const answer = await validateCodeAuthenticationService({ code }, credentialIdentifier);
      setState((draft) => {
        draft.error = '';
      });
      if (isMfaRequired(answer)) {
        setPhase('idle');
        setChallengeToken(answer.challengeToken);
        return;
      }
      setPhase('success');
      await new Promise((resolve) => setTimeout(resolve, SUCCESS_PAUSE_MS));
      continueToNewPassword(answer);
    } catch (error) {
      // Shake the boxes, then empty them and put the cursor back on the first one to type again.
      setPhase('error');
      window.setTimeout(() => {
        setFieldValue('code', []);
        setPhase('idle');
        otpRef.current?.focus();
      }, ERROR_SHAKE_MS);
      const apiError = error as { message?: string; description?: string };
      if (apiError?.message === INVALID_CODE_ERROR) {
        dispatch(
          setStateUiReducer('notificationAlert', {
            type: 'error',
            description: t('validateCode.invalidCodeError'),
          })
        );
        return;
      }
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'error',
          ...(apiError?.message !== undefined && { message: apiError.message }),
          description: apiError?.description || t('validateCode.invalidCodeError'),
        })
      );
    }
  };

  return (
    <div className="validate-code">
      <div className="validate-code__form">
        <div className="validate-code__form__info">
          <LogoComponent className="validate-code__form__logo" />
          {challengeToken ? (
            <MfaChallengeComponent
              challengeToken={challengeToken}
              persistSession={false}
              onVerified={continueToNewPassword}
              onExpired={restartRecovery}
              onBack={backToEmailCode}
            />
          ) : (
            <>
              <span className="validate-code__form__description">
                {t('validateCode.description')}
              </span>
              <div className="validate-code__form__box">
                <span className="validate-code__form__box__title">
                  {t('validateCode.boxTitle')}
                </span>
                <div
                  className={`validate-code__form__box__content-pin-code validate-code__form__box__content-pin-code--${phase}`}
                >
                  <Input.OTP
                    ref={otpRef}
                    onBlur={() => setFieldTouched('code', true)}
                    onChange={(value) => processValidateCode(value)}
                    onInput={(value) => {
                      setFieldValue('code', value);
                    }}
                    formatter={(str) => {
                      return isNaN(Number(str)) ? str.replace(/[A-Za-z]/g, '') || '' : str;
                    }}
                    status={(errors?.code && touched.code) || error ? 'error' : ''}
                    size="large"
                    separator={(i) => (
                      <span key={i} className="validate-code__form__box__otp-separator" />
                    )}
                    value={values.code.join('')}
                    type="tel"
                  />
                  <span className="validate-code__form__box__status" role="status">
                    {phase === 'checking' && t('validateCode.checking')}
                    {phase === 'success' && (
                      <>
                        <SuccessBadgeComponent size="small" />
                        {t('validateCode.verified')}
                      </>
                    )}
                  </span>
                  <span className="validate-code__form__box__text-error">
                    {((errors?.code && touched.code) || error) && (errors.code || error)}
                  </span>
                </div>
              </div>
              <div className="validate-code__form__progress-time">
                <Progress
                  size={70}
                  aria-label={t('validateCode.timeLeftLabel')}
                  type="circle"
                  strokeWidth={7}
                  status={statusProgress}
                  format={() => {
                    if (statusProgress === 'exception') {
                      return <SharedIcons.IconError fill={varStyles['colorElectricRed']} />;
                    }
                    return t('validateCode.timeLeftSeconds', { seconds: timeLeft });
                  }}
                  percent={isTimeUp || statusProgress === 'success' ? 100 : progressPercent}
                />
              </div>
              <div className="validate-code__form__resend">
                <span className="validate-code__form__resend__text">
                  {t('validateCode.resendQuestion')}
                </span>
                <ButtonComponent
                  height="lg"
                  type="primary"
                  onClick={() => resendCode()}
                  disabled={statusProgress === 'exception' ? false : true}
                >
                  {t('validateCode.resendButton')}
                </ButtonComponent>
              </div>
              <div className="validate-code__form__back">
                <Link to="/passwordRecovery" className="validate-code__form__back__text">
                  {t('validateCode.backLink')}
                </Link>
              </div>
            </>
          )}
          <span className="validate-code__form__text-rights-reserved">
            {t('common:rightsReserved', { year: new Date().getFullYear() })}
          </span>
        </div>
      </div>
      <div className="validate-code__content-banner">
        <AuthArtComponent />
      </div>
    </div>
  );
};
