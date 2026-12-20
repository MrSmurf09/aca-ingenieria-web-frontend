// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';

// Libraries
import { useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { useMyPermissionKeysQuery } from '@features/authentication';
import { useTranslation } from 'react-i18next';
import { FiCopy, FiEye, FiEyeOff } from 'react-icons/fi';

// Api
import {
  useCreateUserMutation,
  useRolesQuery,
  useWorkspaceAdminTreeQuery,
} from '../../api/user-administration.queries';

// Constants
import {
  CATALOG_MANAGE_PERMISSION_KEY,
  USER_EMAIL_TAKEN_CODE,
  USER_NICKNAME_TAKEN_CODE,
  USER_ROLE_NOT_ASSIGNABLE_CODE,
} from '../../lib/catalog.const';

// Utils
import {
  getAssignableRoles,
  toCreateUserDto,
  validateCreateUserSchema,
} from '../../lib/user-administration.util';

// Styles
import './create-user-modal.component.scss';

// Types
import type { CreateUserFormValues } from '../../types';

interface CreateUserModalProps {
  onClose: () => void;
}

const INITIAL_VALUES: CreateUserFormValues = { name: '', nickName: '', email: '', roleId: null };

// Two steps in one modal. The form creates the account; the answer carries the temporary password, which lives only
// in this component's state (never in the query cache) and disappears when the modal closes.
export const CreateUserModal = ({ onClose }: CreateUserModalProps) => {
  const [t] = useTranslation('user-administration');
  const { data: roles } = useRolesQuery();
  const { data: tree } = useWorkspaceAdminTreeQuery();
  const { data: myPermissionKeys } = useMyPermissionKeysQuery();
  // Only the roles the caller may assign (the backend refuses the rest with USER-007).
  const assignableRoles = useMemo(
    () =>
      roles && tree && myPermissionKeys
        ? getAssignableRoles(roles, tree, myPermissionKeys, CATALOG_MANAGE_PERMISSION_KEY)
        : null,
    [roles, tree, myPermissionKeys]
  );
  const hasNoAssignableRole = assignableRoles?.length === 0;
  const createUser = useCreateUserMutation();
  // One key per opening: submitting twice (double click, retry after a timeout) never creates two accounts.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [created, setCreated] = useState<{ name: string; temporaryPassword: string | null } | null>(
    null
  );
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const formik = useFormik<CreateUserFormValues>({
    initialValues: INITIAL_VALUES,
    validationSchema: validateCreateUserSchema,
    onSubmit: async (values) => {
      const body = toCreateUserDto(values);
      if (!body) return;
      setErrorMessage(null);
      try {
        const answer = await createUser.mutateAsync({ body, idempotencyKey });
        setCreated({ name: body.name, temporaryPassword: answer.temporaryPassword });
      } catch (error) {
        const apiError = error as { code?: string; message?: string };
        if (apiError.code === USER_EMAIL_TAKEN_CODE) setErrorMessage(t('create.emailTaken'));
        else if (apiError.code === USER_NICKNAME_TAKEN_CODE)
          setErrorMessage(t('create.nickNameTaken'));
        else if (apiError.code === USER_ROLE_NOT_ASSIGNABLE_CODE)
          setErrorMessage(apiError.message ?? t('create.roleNotAssignable'));
        else setErrorMessage(apiError.message ?? t('create.genericError'));
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;
  const isSaving = createUser.isPending;

  const copyPassword = async () => {
    if (!created?.temporaryPassword) return;
    await navigator.clipboard.writeText(created.temporaryPassword);
    setIsCopied(true);
  };

  const renderField = (field: 'name' | 'nickName' | 'email') => {
    const error = touched[field] && errors[field] ? errors[field] : undefined;
    return (
      <label className="create-user__field" htmlFor={`create-user-${field}`}>
        <span className="create-user__label">
          {t(`create.${field}Label`)}
          <span className="create-user__required">*</span>
        </span>
        <InputMainComponent
          id={`create-user-${field}`}
          height="md"
          value={values[field]}
          placeholder={t(`create.${field}Placeholder`)}
          status={error ? 'error' : ''}
          disabled={isSaving}
          onChange={(event) => setFieldValue(field, event.target.value)}
          onBlur={() => setFieldTouched(field, true)}
        />
        <span className="create-user__error">{error}</span>
      </label>
    );
  };

  if (created) {
    return (
      <ModalComponent
        centered
        open
        width={460}
        title={t('create.successTitle')}
        footer={null}
        onCancel={onClose}
      >
        <div className="create-user__success">
          <p className="create-user__text">{t('create.successText', { name: created.name })}</p>
          {created.temporaryPassword ? (
            <>
              <p className="create-user__text">{t('create.passwordHint')}</p>
              <div className="create-user__password">
                <code className="create-user__password-value" data-testid="temporary-password">
                  {isPasswordVisible ? created.temporaryPassword : '•'.repeat(16)}
                </code>
                <ButtonComponent
                  color="primary"
                  variant="outlined"
                  size="small"
                  icon={isPasswordVisible ? <FiEyeOff /> : <FiEye />}
                  aria-label={t(isPasswordVisible ? 'create.hidePassword' : 'create.showPassword')}
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                />
                <ButtonComponent
                  color="primary"
                  variant="outlined"
                  size="small"
                  icon={<FiCopy />}
                  aria-label={t('create.copyPassword')}
                  onClick={() => void copyPassword()}
                />
              </div>
              <span className="create-user__copied" role="status">
                {isCopied ? t('create.copied') : ''}
              </span>
            </>
          ) : (
            <p className="create-user__text">{t('create.replayNotice')}</p>
          )}
          <div className="create-user__actions">
            <ButtonComponent type="primary" onClick={onClose}>
              {t('create.done')}
            </ButtonComponent>
          </div>
        </div>
      </ModalComponent>
    );
  }

  const roleError = touched.roleId && errors.roleId ? errors.roleId : undefined;

  return (
    <ModalComponent
      centered
      open
      width={480}
      title={t('create.title')}
      footer={null}
      mask={{ closable: !isSaving }}
      onCancel={() => !isSaving && onClose()}
    >
      <form className="create-user__form" onSubmit={formik.handleSubmit} noValidate>
        {renderField('name')}
        {renderField('nickName')}
        {renderField('email')}
        <label className="create-user__field" htmlFor="create-user-role">
          <span className="create-user__label">
            {t('create.roleLabel')}
            <span className="create-user__required">*</span>
          </span>
          <SelectMainComponent
            id="create-user-role"
            height="md"
            placeholder={t('create.rolePlaceholder')}
            status={roleError ? 'error' : ''}
            disabled={isSaving || hasNoAssignableRole}
            value={values.roleId}
            options={(assignableRoles ?? []).map((role) => ({ label: role.label, value: role.id }))}
            onChange={(value: number) => setFieldValue('roleId', value)}
            onBlur={() => setFieldTouched('roleId', true)}
          />
          <span className="create-user__error">{roleError}</span>
        </label>
        {hasNoAssignableRole && (
          <p className="create-user__error create-user__error--form" role="alert">
            {t('create.noAssignableRoles')}
          </p>
        )}
        {errorMessage && (
          <p className="create-user__error create-user__error--form" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="create-user__actions">
          <ButtonComponent color="primary" variant="outlined" disabled={isSaving} onClick={onClose}>
            {t('create.cancel')}
          </ButtonComponent>
          <ButtonComponent
            type="primary"
            htmlType="submit"
            loading={isSaving}
            disabled={hasNoAssignableRole}
          >
            {t('create.submit')}
          </ButtonComponent>
        </div>
      </form>
    </ModalComponent>
  );
};
