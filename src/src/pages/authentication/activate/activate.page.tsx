// Assets
import { SharedIcons } from '@assets/index';

// Components - shared
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { AuthArtComponent } from '@shared/ui/auth-art/auth-art.component';

// Libraries
import { useEffect, useState } from 'react';
import { useFormik } from 'formik';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

// Features
import {
  clearKeysAuthenticationService,
  getLandingRoute,
  getTokenAuthenticationService,
  logoutAuthenticationService,
  getPermissionsAuthenticationService,
  isMfaRequired,
  loginAuthenticationService,
  setRolesAuthenticationService,
  useActivateAccountMutation,
  validateNewPasswordSchema,
} from '@features/authentication';

// Styles
import './activate.page.scss';

// Code of the backend error for a link that is unknown, expired, used or replaced.
const INVALID_LINK_CODE = 'ACTIVATION-001';

type Status = 'form' | 'invalid' | 'done';

// Public page of the invitation link (`/activate?token=…`). The token is read once into state and removed from the
// address bar, so it does not stay in the history, a screenshot or a Referer header.
export const ActivatePage = () => {
  const [t] = useTranslation('authentication');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [token] = useState(() => searchParams.get('token') ?? '');
  const [status, setStatus] = useState<Status>(token ? 'form' : 'invalid');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const queryClient = useQueryClient();
  const activateAccount = useActivateAccountMutation();

  useEffect(() => {
    if (searchParams.has('token')) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  // The account is active: sign the person in with the password just chosen, through the normal login (its lockout and
  // second factor included). Whatever stops it, the person still has the button to sign in by hand.
  const signIn = async (email: string, password: string) => {
    setIsSigningIn(true);
    try {
      // The link works in any browser, also in one with someone else's session: end it and drop what it cached, so the
      // new account never sees the data of the previous one.
      const previousToken = getTokenAuthenticationService();
      if (previousToken) await logoutAuthenticationService(previousToken).catch(() => undefined);
      clearKeysAuthenticationService();
      queryClient.clear();
      const answer = await loginAuthenticationService({ email, password });
      if (isMfaRequired(answer) || answer.mustChangePassword) {
        setStatus('done');
        return;
      }
      const permissions = await getPermissionsAuthenticationService();
      setRolesAuthenticationService(permissions);
      navigate(getLandingRoute(permissions), { replace: true });
    } catch {
      // Whatever half-opened session is left is closed: the person signs in by hand.
      clearKeysAuthenticationService();
      setStatus('done');
    } finally {
      setIsSigningIn(false);
    }
  };

  const { handleSubmit, setFieldValue, setFieldTouched, values, touched, errors } = useFormik({
    initialValues: { password: '', passwordConfirmation: '' },
    initialErrors: { password: '0', passwordConfirmation: '' },
    validationSchema: validateNewPasswordSchema,
    onSubmit: async () => {
      setErrorMessage(null);
      try {
        const { email } = await activateAccount.mutateAsync({ token, password: values.password });
        await signIn(email, values.password);
      } catch (error) {
        const apiError = error as { code?: string; message?: string };
        if (apiError.code === INVALID_LINK_CODE) setStatus('invalid');
        else setErrorMessage(apiError.message ?? t('activate.genericError'));
      }
    },
  });

  const errorValidPassword = (codes: string[]) =>
    Boolean(errors.password) && codes.some((code) => errors.password?.includes(code));

  const renderStatus = (title: string, text: string, action: string) => (
    <div className="activate-status" role="status">
      <h1 className="activate-status__title">{title}</h1>
      <p className="activate-status__text">{text}</p>
      <ButtonComponent
        height="lg"
        type="primary"
        onClick={() => navigate('/login', { replace: true })}
      >
        {action}
      </ButtonComponent>
    </div>
  );

  const renderForm = () => (
    <form onSubmit={handleSubmit} className="activate__form__info" noValidate>
      <img alt="icon_app" className="activate__form__logo" src={SharedIcons.icon_app} />
      <div className="activate-status">
        <h1 className="activate-status__title">{t('activate.title')}</h1>
        <p className="activate-status__text">{t('activate.subtitle')}</p>
      </div>
      <div className="activate__form__box-inputs">
        <div className="activate__form__content-input">
          <InputPasswordComponent
            height="lg"
            value={values.password}
            placeholder={t('newPassword.passwordPlaceholder')}
            onBlur={() => setFieldTouched('password', true)}
            onChange={(event) => setFieldValue('password', event?.target?.value)}
            status={errors.password && touched.password ? 'error' : ''}
            autoComplete="new-password"
            name="password"
          />
          <span className="activate__form__input-text-error">
            {errors.password &&
              touched.password &&
              errors.password.includes('0') &&
              t('newPassword.passwordRequiredHint')}
          </span>
        </div>
        <div className="activate__form__content-input">
          <InputPasswordComponent
            height="lg"
            placeholder={t('newPassword.confirmPasswordPlaceholder')}
            value={values.passwordConfirmation}
            onBlur={() => setFieldTouched('passwordConfirmation', true)}
            onChange={(event) => setFieldValue('passwordConfirmation', event?.target?.value)}
            status={errors.passwordConfirmation && touched.passwordConfirmation ? 'error' : ''}
            autoComplete="new-password"
            name="passwordConfirmation"
          />
          <span className="activate__form__input-text-error">
            {errors.passwordConfirmation &&
              touched.passwordConfirmation &&
              errors.passwordConfirmation}
          </span>
        </div>
      </div>
      <div className="activate__form__requirements">
        <span className="activate__form__requirements__title">
          {t('newPassword.requirementsTitle')}
        </span>
        {(
          [
            ['0', '1', 'requirementMinLength'],
            ['0', '2', 'requirementNumber'],
            ['0', '3', 'requirementUppercase'],
            ['0', '4', 'requirementSpecialChar'],
          ] as const
        ).map(([required, rule, key]) => (
          <span
            key={key}
            className={`activate__form__requirements__description${
              errorValidPassword([required, rule]) ? '' : '-success'
            }`}
          >
            {t(`newPassword.${key}`)}
          </span>
        ))}
      </div>
      {errorMessage && (
        <span className="activate__form__input-text-error" role="alert">
          {errorMessage}
        </span>
      )}
      <ButtonComponent
        height="lg"
        htmlType="submit"
        type="primary"
        loading={activateAccount.isPending || isSigningIn}
        disabled={Object.keys(errors).length > 0}
      >
        {t('activate.submitButton')}
      </ButtonComponent>
      <span className="activate__form__text-rights-reserved">
        {t('common:rightsReserved', { year: new Date().getFullYear() })}
      </span>
    </form>
  );

  return (
    <div className="activate">
      <div className="activate__form">
        {status === 'form' && renderForm()}
        {status === 'invalid' && (
          <div className="activate__form__info">
            {renderStatus(
              t('activate.invalidTitle'),
              t('activate.invalidText'),
              t('activate.backToLogin')
            )}
          </div>
        )}
        {status === 'done' && (
          <div className="activate__form__info">
            {renderStatus(
              t('activate.successTitle'),
              t('activate.successText'),
              t('activate.goToLogin')
            )}
          </div>
        )}
      </div>
      <div className="activate__content-banner">
        <AuthArtComponent />
      </div>
    </div>
  );
};
