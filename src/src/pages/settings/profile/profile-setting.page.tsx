// Components
import { BreadcrumbComponent } from '@shared/ui/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';

// Libraries
import { useFormik } from 'formik';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FiChevronLeft, FiSave } from 'react-icons/fi';

// Features
import {
  clearKeysAuthenticationService,
  getLandingRoute,
  getUserRolesAuthenticationService,
  setMultiStateAuthenticationReducer,
} from '@features/authentication';
import {
  WRONG_CURRENT_PASSWORD_ERROR,
  getPasswordRuleStatus,
  getProfileChanges,
  isPasswordChangeRequested,
  useChangeMyPasswordMutation,
  useMyProfileQuery,
  useUpdateMyProfileMutation,
  validateProfileSchema,
} from '@features/settings-profile';
import type {
  MyProfileDto,
  PasswordRuleStatus,
  ProfileFormValues,
} from '@features/settings-profile';
import { TwoStepVerificationSectionComponent } from '@features/two-step-verification';
import { ProfilePhotoComponent } from '@features/user-avatar';

// Reducers
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './profile-setting.page.scss';

const PASSWORD_RULES: (keyof PasswordRuleStatus)[] = ['minLength', 'digit', 'uppercase', 'special'];

export const ProfileSettingPage = () => {
  const navigate = useNavigate();
  const [t] = useTranslation('settings-profile');
  const { data: profile, isLoading, isError, refetch } = useMyProfileQuery();

  return (
    <div className="profile-setting">
      <BreadcrumbComponent
        className="profile-setting__breadcrumb"
        items={[
          {
            title: t('breadcrumbHome'),
            onClick: () => navigate(getLandingRoute(getUserRolesAuthenticationService())),
          },
          { title: t('title') },
        ]}
      />
      {isLoading && <SkeletonComponent variant="form" />}
      {isError && (
        <div className="profile-setting__error">
          <p className="profile-setting__error-text">{t('loadErrorMessage')}</p>
          <ButtonComponent color="primary" variant="outlined" onClick={() => refetch()}>
            {t('retryButton')}
          </ButtonComponent>
        </div>
      )}
      {profile && <ProfileForm profile={profile} />}
    </div>
  );
};

// Mounted only once the profile is loaded, so Formik starts from real data without a sync effect.
function ProfileForm({ profile }: { profile: MyProfileDto }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [t] = useTranslation('settings-profile');
  const updateProfileMutation = useUpdateMyProfileMutation();
  const changePasswordMutation = useChangeMyPasswordMutation();

  const notify = (type: 'success' | 'error' | 'info', description: string) => {
    dispatch(setStateUiReducer('notificationAlert', { type, description }));
  };

  // The backend revokes every refresh token after a password change, so the session ends here too.
  const endSession = () => {
    clearKeysAuthenticationService();
    queryClient.clear();
    dispatch(setMultiStateAuthenticationReducer({ isLogged: false, userLogged: undefined }));
    navigate('/login', { replace: true });
  };

  const {
    handleSubmit,
    setFieldValue,
    setFieldTouched,
    setFieldError,
    resetForm,
    values,
    errors,
    touched,
    isSubmitting,
  } = useFormik<ProfileFormValues>({
    initialValues: {
      name: profile.name,
      nickName: profile.nickName,
      email: profile.email,
      currentPassword: '',
      newPassword: '',
      newPasswordConfirmation: '',
    },
    validationSchema: validateProfileSchema,
    onSubmit: async (formValues) => {
      const changes = getProfileChanges(profile, formValues);
      const changingPassword = isPasswordChangeRequested(formValues);
      if (!changes && !changingPassword) {
        notify('info', t('noChangesMessage'));
        return;
      }

      try {
        if (changes) await updateProfileMutation.mutateAsync(changes);
        if (changingPassword) {
          await changePasswordMutation.mutateAsync({
            currentPassword: formValues.currentPassword,
            newPassword: formValues.newPassword,
          });
          notify('success', t('passwordChangedMessage'));
          endSession();
          return;
        }
        notify('success', t('updateSuccessMessage'));
        resetForm({
          values: {
            ...formValues,
            name: formValues.name.trim(),
            nickName: formValues.nickName.trim(),
            email: formValues.email.trim(),
          },
        });
      } catch (error) {
        const apiError = error as { message?: string; description?: string };
        if (apiError?.message === WRONG_CURRENT_PASSWORD_ERROR) {
          setFieldError('currentPassword', t('wrongCurrentPassword'));
          notify('error', t('wrongCurrentPassword'));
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

  const passwordRules = getPasswordRuleStatus(values.newPassword);

  const fieldError = (field: keyof ProfileFormValues) =>
    touched[field] && errors[field] ? errors[field] : undefined;

  const renderField = (
    field: keyof ProfileFormValues,
    options: { label: string; placeholder?: string; type?: 'text' | 'password'; required?: boolean }
  ) => {
    const error = fieldError(field);
    const Input = options.type === 'password' ? InputPasswordComponent : InputMainComponent;
    return (
      <label className="profile-setting__field" htmlFor={`profile-${field}`}>
        <span className="profile-setting__field-label">
          {options.label}
          {options.required && <span className="profile-setting__field-required">*</span>}
        </span>
        <Input
          id={`profile-${field}`}
          height="md"
          value={values[field]}
          placeholder={options.placeholder}
          status={error ? 'error' : ''}
          onChange={(event) => setFieldValue(field, event.target.value)}
          onBlur={() => setFieldTouched(field, true)}
        />
        <span className="profile-setting__field-error">{error}</span>
      </label>
    );
  };

  return (
    <>
      <form className="profile-setting__container" onSubmit={handleSubmit} noValidate>
        <aside className="profile-setting__banner">
          <ProfilePhotoComponent
            userId={profile.id}
            name={profile.name}
            avatarFileId={profile.avatarFileId}
            onNotify={notify}
          />
          <div className="profile-setting__identity">
            <span className="profile-setting__identity-name">{profile.name}</span>
            <span className="profile-setting__identity-role">
              {profile.roleLabel ?? t('noRole')}
            </span>
            <span className="profile-setting__identity-email">{profile.email}</span>
          </div>
        </aside>

        <section className="profile-setting__form">
          <div className="profile-setting__body">
            <div className="profile-setting__section">
              <h2 className="profile-setting__section-title">{t('personalInfoTitle')}</h2>
              <div className="profile-setting__fields">
                {renderField('name', {
                  label: t('nameLabel'),
                  placeholder: t('namePlaceholder'),
                  required: true,
                })}
                {renderField('nickName', {
                  label: t('nickNameLabel'),
                  placeholder: t('nickNamePlaceholder'),
                  required: true,
                })}
                {renderField('email', {
                  label: t('emailLabel'),
                  placeholder: t('emailPlaceholder'),
                  required: true,
                })}
              </div>
            </div>

            <hr className="profile-setting__divider" />

            <div className="profile-setting__section">
              <div className="profile-setting__section-header">
                <h2 className="profile-setting__section-title">{t('passwordTitle')}</h2>
                <p className="profile-setting__section-description">{t('passwordDescription')}</p>
              </div>
              <div className="profile-setting__fields">
                {renderField('currentPassword', {
                  label: t('currentPasswordLabel'),
                  type: 'password',
                })}
                {renderField('newPassword', { label: t('newPasswordLabel'), type: 'password' })}
                {renderField('newPasswordConfirmation', {
                  label: t('newPasswordConfirmationLabel'),
                  type: 'password',
                })}
              </div>
              <div className="profile-setting__requirements">
                <span className="profile-setting__requirements-title">
                  {t('requirementsTitle')}
                </span>
                <ul className="profile-setting__requirements-list">
                  {PASSWORD_RULES.map((rule) => (
                    <li
                      key={rule}
                      className={`profile-setting__requirement${passwordRules[rule] ? ' profile-setting__requirement--met' : ''}`}
                    >
                      <span className="profile-setting__requirement-dot" aria-hidden="true" />
                      {t(`requirements.${rule}`)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="profile-setting__footer">
            <ButtonComponent
              color="primary"
              variant="outlined"
              icon={<FiChevronLeft />}
              disabled={isSubmitting}
              onClick={() => navigate(getLandingRoute(getUserRolesAuthenticationService()))}
            >
              {t('backButton')}
            </ButtonComponent>
            <ButtonComponent
              type="primary"
              htmlType="submit"
              icon={<FiSave />}
              loading={isSubmitting}
            >
              {t('saveButton')}
            </ButtonComponent>
          </div>
        </section>
      </form>
      {/* Outside the form on purpose: its modals have forms of their own, and a submit bubbles through React portals. */}
      <div className="profile-setting__security">
        <TwoStepVerificationSectionComponent onNotify={notify} onSessionEnded={endSession} />
      </div>
    </>
  );
}
