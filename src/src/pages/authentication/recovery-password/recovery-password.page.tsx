// Assets
import { SharedIcons } from '@assets/index';

// Components - shared
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { ButtonComponent } from '@shared/ui/button/button.component';

import { AuthArtComponent } from '@shared/ui/auth-art/auth-art.component';

// Libraries
import { useFormik } from 'formik';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';

// Features
import {
  setCredentialIdAuthenticationService,
  setEmailAuthenticationService,
  validateEmailAuthenticationService,
  validateRecoveryPasswordSchema,
} from '@features/authentication';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './recovery-password.page.scss';

export const RecoveryPasswordPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [t] = useTranslation('authentication');

  const { handleSubmit, setFieldValue, setFieldTouched, values, errors, touched } = useFormik({
    initialValues: {
      email: '',
    },
    initialErrors: {
      email: '',
    },
    validationSchema: validateRecoveryPasswordSchema,
    onSubmit: () => {
      validateEmail();
    },
  });

  const validateEmail = async () => {
    try {
      setEmailAuthenticationService(values.email);
      const respEmail = await validateEmailAuthenticationService(values);
      setCredentialIdAuthenticationService(respEmail.credential);
      navigate('/validateCode', { replace: true });
    } catch (error) {
      const apiError = error as { message?: string; description?: string };
      dispatch(
        setStateUiReducer('notificationAlert', {
          type: 'error',
          ...(apiError?.message !== undefined && { message: apiError.message }),
          description: apiError?.description || t('recoveryPassword.emailNotFoundError'),
        })
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="recovery-password">
      <div className="recovery-password__form">
        <div className="recovery-password__form__info">
          <img
            alt="icon_app"
            src={SharedIcons.icon_app}
            className="recovery-password__form__logo"
          />
          <div className="recovery-password__form__box-titles">
            <span className="recovery-password__form__title">{t('recoveryPassword.title')}</span>
            <span className="recovery-password__form__sub-title">
              {t('recoveryPassword.subtitle')}
            </span>
          </div>
          <div className="recovery-password__form__content-input">
            <label className="recovery-password__form__label" htmlFor="recovery-email">
              {t('recoveryPassword.emailLabel')}
            </label>
            <InputMainComponent
              id="recovery-email"
              height="lg"
              placeholder="nombre@correo.com"
              value={values.email}
              onBlur={() => setFieldTouched('email', true)}
              onChange={(e) => setFieldValue('email', e?.target?.value)}
            />
            <span className="recovery-password__form__input-text-error">
              {errors?.email && touched?.email && errors?.email}
            </span>
          </div>
          <div className="recovery-password__form__box-button">
            <ButtonComponent
              height="lg"
              type="primary"
              htmlType="submit"
              disabled={Object.keys(errors).length !== 0 || !values.email.length}
            >
              {t('recoveryPassword.submitButton')}
            </ButtonComponent>
            <ButtonComponent
              height="lg"
              color="primary"
              variant="outlined"
              onClick={() => navigate('/login', { replace: true })}
            >
              {t('recoveryPassword.backButton')}
            </ButtonComponent>
          </div>
          <span className="recovery-password__form__text-rights-reserved">
            {t('common:rightsReserved', { year: new Date().getFullYear() })}
          </span>
        </div>
      </div>
      <div className="recovery-password__content-banner">
        <AuthArtComponent />
      </div>
    </form>
  );
};
