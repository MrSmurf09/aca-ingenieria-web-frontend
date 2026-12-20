// Assets
import { SharedIcons } from '@assets/index';

// Components - shared
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useFormik } from 'formik';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';

// Features
import {
  clearKeysAuthenticationService,
  setMultiStateAuthenticationReducer,
  validateNewPasswordSchema,
} from '@features/authentication';
import {
  WRONG_CURRENT_PASSWORD_ERROR,
  useChangeMyPasswordMutation,
} from '@features/settings-profile';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './password-change-required.page.scss';

const validateSchema = validateNewPasswordSchema.concat(
  Yup.object({ currentPassword: Yup.string().required('0') })
);

// The account was created by an administrator with a temporary password: until it is replaced, the backend refuses
// every other route (403 GLOBAL-005) and the HTTP layer sends the user here.
export const PasswordChangeRequiredPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [t] = useTranslation('authentication');
  const changePassword = useChangeMyPasswordMutation();

  const { handleSubmit, setFieldValue, setFieldTouched, setFieldError, values, touched, errors } =
    useFormik({
      initialValues: { currentPassword: '', password: '', passwordConfirmation: '' },
      initialErrors: { currentPassword: '0', password: '0' },
      validationSchema: validateSchema,
      onSubmit: async () => {
        try {
          await changePassword.mutateAsync({
            currentPassword: values.currentPassword,
            newPassword: values.password,
          });
          // The backend revoked every refresh token: sign in again with the new password.
          clearKeysAuthenticationService();
          queryClient.clear();
          dispatch(setMultiStateAuthenticationReducer({ isLogged: false, userLogged: undefined }));
          navigate('/login', { replace: true });
          dispatch(
            setStateUiReducer('notificationAlert', {
              type: 'success',
              description: t('passwordChangeRequired.successMessage'),
            })
          );
        } catch (error) {
          const apiError = error as { message?: string; description?: string };
          if (apiError?.message === WRONG_CURRENT_PASSWORD_ERROR) {
            setFieldError('currentPassword', t('passwordChangeRequired.wrongCurrentPassword'));
            return;
          }
          dispatch(
            setStateUiReducer('notificationAlert', {
              type: 'error',
              ...(apiError?.message !== undefined && { message: apiError.message }),
              ...(apiError?.description !== undefined && { description: apiError.description }),
            })
          );
        }
      },
    });

  const hasRuleError = (codes: string[]) =>
    Boolean(errors.password && codes.some((code) => errors.password?.includes(code)));

  const requirements = [
    { codes: ['0', '1'], key: 'newPassword.requirementMinLength' },
    { codes: ['0', '2'], key: 'newPassword.requirementNumber' },
    { codes: ['0', '3'], key: 'newPassword.requirementUppercase' },
    { codes: ['0', '4'], key: 'newPassword.requirementSpecialChar' },
  ];

  return (
    <div className="password-change-required">
      <form onSubmit={handleSubmit} className="password-change-required__form" noValidate>
        <img alt="icon_app" className="password-change-required__logo" src={SharedIcons.icon_app} />
        <h1 className="password-change-required__title">{t('passwordChangeRequired.title')}</h1>
        <p className="password-change-required__text">{t('passwordChangeRequired.description')}</p>
        <InputPasswordComponent
          height="lg"
          name="currentPassword"
          autoComplete="current-password"
          placeholder={t('passwordChangeRequired.currentPlaceholder')}
          value={values.currentPassword}
          status={errors.currentPassword && touched.currentPassword ? 'error' : ''}
          onBlur={() => setFieldTouched('currentPassword', true)}
          onChange={(event) => setFieldValue('currentPassword', event.target.value)}
        />
        <span className="password-change-required__error">
          {touched.currentPassword && errors.currentPassword !== '0' ? errors.currentPassword : ''}
        </span>
        <InputPasswordComponent
          height="lg"
          name="password"
          autoComplete="new-password"
          placeholder={t('newPassword.passwordPlaceholder')}
          value={values.password}
          status={errors.password && touched.password ? 'error' : ''}
          onBlur={() => setFieldTouched('password', true)}
          onChange={(event) => setFieldValue('password', event.target.value)}
        />
        <InputPasswordComponent
          height="lg"
          autoComplete="new-password"
          placeholder={t('newPassword.confirmPasswordPlaceholder')}
          value={values.passwordConfirmation}
          status={errors.passwordConfirmation && touched.passwordConfirmation ? 'error' : ''}
          onBlur={() => setFieldTouched('passwordConfirmation', true)}
          onChange={(event) => setFieldValue('passwordConfirmation', event.target.value)}
        />
        <span className="password-change-required__error">
          {touched.passwordConfirmation ? errors.passwordConfirmation : ''}
        </span>
        <ul className="password-change-required__requirements">
          {requirements.map(({ codes, key }) => (
            <li
              key={key}
              className={`password-change-required__requirement${
                hasRuleError(codes) ? '' : ' password-change-required__requirement--met'
              }`}
            >
              {t(key)}
            </li>
          ))}
        </ul>
        <ButtonComponent
          height="lg"
          htmlType="submit"
          type="primary"
          loading={changePassword.isPending}
          disabled={Object.keys(errors).length > 0}
        >
          {t('newPassword.submitButton')}
        </ButtonComponent>
      </form>
    </div>
  );
};
