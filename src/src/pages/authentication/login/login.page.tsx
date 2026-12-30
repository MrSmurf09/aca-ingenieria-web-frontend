// Assets
import { SharedIcons } from '@/assets';

// Components - shared
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { ButtonComponent } from '@shared/ui/button/button.component';

import { AuthArtComponent } from '@shared/ui/auth-art/auth-art.component';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';

// Features
import {
  getLandingRoute,
  getPermissionsAuthenticationService,
  INVALID_CREDENTIALS_ERROR,
  isMfaRequired,
  loginAuthenticationService,
  MfaChallengeComponent,
  setRolesAuthenticationService,
  SOCIAL_PROVIDERS,
  SocialLoginButtonsComponent,
  validateLoginSchema,
} from '@features/authentication';
import type { LoginResponseDto } from '@features/authentication';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './login.page.scss';

export const LoginPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [t] = useTranslation('authentication');

  // The second step of the sign-in is a state of this page, not a route: the challenge is a credential for a few
  // minutes and lives only here (never in storage, the URL or the store). `null` means the credentials step.
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState(false);

  const { handleSubmit, setFieldValue, setFieldTouched, resetForm, values, errors, touched } =
    useFormik({
      initialValues: {
        email: '',
        password: '',
      },
      validationSchema: validateLoginSchema,
      onSubmit: () => {
        validateLogin();
      },
    });

  const reportError = (error: unknown) => {
    const apiError = error as { message?: string; description?: string };
    if (apiError?.message === INVALID_CREDENTIALS_ERROR) {
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'error',
          message: t('login.invalidCredentialsError'),
        })
      );
      return;
    }
    dispatch(
      setStateUiReducer('notificationAlert', {
        type: 'error',
        ...(apiError?.message !== undefined && { message: apiError.message }),
        ...(apiError?.description !== undefined && { description: apiError.description }),
      })
    );
  };

  // What follows a session, whether it came from the password alone or after the second factor.
  const finishLogin = async (session: LoginResponseDto) => {
    try {
      if (session.mustChangePassword) {
        // Every other route answers 403 until the temporary password is replaced.
        navigate('/password-change-required', { replace: true });
        return;
      }
      const resPermissions = await getPermissionsAuthenticationService();
      setRolesAuthenticationService(resPermissions);
      navigate(getLandingRoute(resPermissions), { replace: true });
    } catch (error) {
      reportError(error);
    }
  };

  const validateLogin = async () => {
    try {
      const answer = await loginAuthenticationService(values);
      if (isMfaRequired(answer)) {
        // No session yet: only the challenge, kept in this component's state until the code is verified.
        setExpiredNotice(false);
        setChallengeToken(answer.challengeToken);
        return;
      }
      await finishLogin(answer);
    } catch (error) {
      reportError(error);
    }
  };

  // Leaving the second step drops the challenge and the typed password: the user starts again from the credentials.
  const returnToCredentials = (expired: boolean) => {
    setChallengeToken(null);
    setExpiredNotice(expired);
    resetForm({ values: { email: values.email, password: '' } });
  };

  return (
    <div className="login">
      <div className="login__form">
        <div className="login__form__info">
          <img alt="icon_app" className="login__form__logo" src={SharedIcons.icon_app} />
          {challengeToken ? (
            <MfaChallengeComponent
              challengeToken={challengeToken}
              onVerified={finishLogin}
              onExpired={() => returnToCredentials(true)}
              onBack={() => returnToCredentials(false)}
            />
          ) : (
            <form className="login__form__credentials" onSubmit={handleSubmit}>
              <div className="login__form__box-titles">
                <span className="login__form__title">{t('login.title')}</span>
                <span className="login__form__sub-title">{t('login.subtitle')}</span>
              </div>
              {expiredNotice && (
                <p className="login__form__notice" role="alert">
                  {t('login.mfa.expiredError')}
                </p>
              )}
              <div className="login__form__box-inputs">
                <div className="login__form__content-input">
                  <label className="login__form__label" htmlFor="login-email">
                    {t('login.emailLabel')}
                  </label>
                  <InputMainComponent
                    id="login-email"
                    height="lg"
                    value={values.email}
                    placeholder="nombre@correo.com"
                    onChange={(e) => setFieldValue('email', e.target.value)}
                    onBlur={() => setFieldTouched('email', true)}
                    autoComplete="new-password"
                    status={errors?.email && touched?.email ? 'error' : ''}
                  />
                  <span className="login__form__input-text-error">
                    {errors?.email && touched?.email && errors?.email}
                  </span>
                </div>
                <div className="login__form__content-input">
                  <label className="login__form__label" htmlFor="login-password">
                    {t('login.passwordLabel')}
                  </label>
                  <InputPasswordComponent
                    id="login-password"
                    height="lg"
                    value={values.password}
                    placeholder={t('login.passwordPlaceholder')}
                    onChange={(e) => setFieldValue('password', e?.target?.value)}
                    onBlur={() => setFieldTouched('password', true)}
                    autoComplete="new-password"
                    status={errors?.password && touched?.password ? 'error' : ''}
                  />
                  <span className="login__form__input-text-error">
                    {errors?.password && touched?.password && errors?.password}
                  </span>
                </div>
              </div>
              <ButtonComponent
                height="lg"
                type="primary"
                htmlType="submit"
                className="login__form__button"
                disabled={Object.keys(errors)?.length !== 0 || !values?.email?.length}
              >
                {t('login.submitButton')}
              </ButtonComponent>
              <SocialLoginButtonsComponent providers={SOCIAL_PROVIDERS} />
              <div className="login__form__box-info-text">
                <Link to="/passwordRecovery" className="login__form__info-text-link">
                  {t('login.recoverLink')}
                </Link>
              </div>
            </form>
          )}
          <div className="login__form__box-rights-reserved">
            <span className="login__form__text-rights-reserved">
              {t('common:rightsReserved', { year: new Date().getFullYear() })}
            </span>
          </div>
        </div>
      </div>
      <div className="login__content-banner">
        <AuthArtComponent />
      </div>
    </div>
  );
};
