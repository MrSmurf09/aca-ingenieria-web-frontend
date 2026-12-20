// Assets
import { SharedIcons } from '@assets/index';

// Components - shared
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

// Features
import {
  clearKeysRecoveryAuthenticationService,
  recoveryPasswordAuthenticationService,
  setStateAuthenticationReducer,
  validateNewPasswordSchema,
} from '@features/authentication';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './new-password.page.scss';

// Types
import type { RootState } from '@/app/store/root-reducer.store';

export const NewPasswordPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [t] = useTranslation('authentication');
  const [finished, setFinished] = useState(false);
  const { recoveryToken } = useSelector((state: RootState) => state.AuthenticationReducer);

  const { handleSubmit, setFieldValue, setFieldTouched, values, touched, errors } = useFormik({
    initialValues: {
      password: '',
      passwordConfirmation: '',
    },
    initialErrors: {
      password: '0',
      passwordConfirmation: '',
    },
    validationSchema: validateNewPasswordSchema,
    onSubmit: () => {
      processChangePassword();
    },
  });

  const processChangePassword = async () => {
    try {
      await recoveryPasswordAuthenticationService({ password: values.password, recoveryToken });
      setFinished(true);
      clearKeysRecoveryAuthenticationService();
      navigate('/login', { replace: true });
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'success',
          description: t('newPassword.successMessage'),
        })
      );
      // `navigate` does not unmount this page synchronously: `finished` keeps the guard below from sending
      // the user back to /passwordRecovery when the token is cleared.
      dispatch(setStateAuthenticationReducer('recoveryToken', ''));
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

  // Reached without a verified code (direct URL, page reload): the token lives in memory only, so start over.
  if (finished) return null;
  if (!recoveryToken) return <Navigate to="/passwordRecovery" replace />;

  const errorValidPassword = (values: string[]) => {
    if (!errors?.password) return false;
    return values?.some((c) => errors?.password && errors?.password.includes(c));
  };

  return (
    <div className="new-password">
      <div className="new-password__form">
        <form onSubmit={handleSubmit} className="new-password__form__info">
          <img alt="icon_app" className="new-password__form__logo" src={SharedIcons.icon_app} />
          <div className="new-password__form__box-inputs">
            <div className="new-password__form__content-input">
              <InputPasswordComponent
                height="lg"
                value={values.password}
                placeholder={t('newPassword.passwordPlaceholder')}
                onBlur={() => setFieldTouched('password', true)}
                onChange={(e) => setFieldValue('password', e?.target?.value)}
                status={errors?.password && touched?.password ? 'error' : ''}
                autoComplete="new-password"
                name="password"
              />
              <span className="new-password__form__input-text-error">
                {errors?.password &&
                  touched?.password &&
                  errors?.password.includes('0') &&
                  t('newPassword.passwordRequiredHint')}
              </span>
            </div>
            <div className="new-password__form__content-input">
              <InputPasswordComponent
                height="lg"
                placeholder={t('newPassword.confirmPasswordPlaceholder')}
                value={values.passwordConfirmation}
                onBlur={() => setFieldTouched('passwordConfirmation', true)}
                onChange={(e) => setFieldValue('passwordConfirmation', e?.target?.value)}
                status={
                  errors?.passwordConfirmation && touched?.passwordConfirmation ? 'error' : ''
                }
              />
              <span className="new-password__form__input-text-error">
                {errors?.passwordConfirmation &&
                  touched?.passwordConfirmation &&
                  errors.passwordConfirmation}
              </span>
            </div>
          </div>
          <div className="new-password__form__requirements">
            <span className="new-password__form__requirements__title">
              {t('newPassword.requirementsTitle')}
            </span>
            <span
              className={`new-password__form__requirements__description${
                !errorValidPassword(['0', '1']) ? '-success' : ''
              }`}
            >
              {t('newPassword.requirementMinLength')}
            </span>
            <span
              className={`new-password__form__requirements__description${
                !errorValidPassword(['0', '2']) ? '-success' : ''
              }`}
            >
              {t('newPassword.requirementNumber')}
            </span>
            <span
              className={`new-password__form__requirements__description${
                !errorValidPassword(['0', '3']) ? '-success' : ''
              }`}
            >
              {t('newPassword.requirementUppercase')}
            </span>
            <span
              className={`new-password__form__requirements__description${
                !errorValidPassword(['0', '4']) ? '-success' : ''
              }`}
            >
              {t('newPassword.requirementSpecialChar')}
            </span>
          </div>
          <ButtonComponent
            height="lg"
            htmlType="submit"
            type="primary"
            disabled={Object.keys(errors).length > 0}
          >
            {t('newPassword.submitButton')}
          </ButtonComponent>
          <div className="new-password__form__back">
            <Link to="/validateCode" className="new-password__form__back__text">
              {t('newPassword.backLink')}
            </Link>
          </div>
          <span className="new-password__form__text-rights-reserved">
            {t('common:rightsReserved', { year: new Date().getFullYear() })}
          </span>
        </form>
      </div>
      <div className="new-password__content-banner">
        <img
          alt="icon_banner"
          className="new-password__content-banner__icon"
          src={SharedIcons.icon_banner}
        />
      </div>
    </div>
  );
};
