// Components
import { BreadcrumbComponent } from '@shared/ui/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SwitchComponent } from '@shared/ui/switch/switch.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Libraries
import { useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { FiChevronLeft, FiSave, FiTrash2 } from 'react-icons/fi';

// Features
import {
  DeleteUserModal,
  PermissionsEditorComponent,
  USERS_DELETE_PERMISSION_KEY,
  changeRole,
  createUserSelection,
  getBasicInfoChanges,
  getRoleTagVariant,
  isSameSelection,
  toOverridesDto,
  useAdminUpdateUserMutation,
  useAssignUserPermissionsMutation,
  useRolesQuery,
  useUserPermissionsQuery,
  useUserQuery,
  USERS_EDIT_PERMISSION_KEY,
  useWorkspaceAdminTreeQuery,
  validateUserBasicInfoSchema,
} from '@features/user-administration';
import type {
  PermissionsSelection,
  RoleDto,
  UserBasicInfoFormValues,
  UserListItemDto,
  UserPermissionsDto,
  WorkspaceAdminTreeItem,
} from '@features/user-administration';

// Reducers
import { AdminRemovePhotoComponent, UserAvatarComponent } from '@features/user-avatar';
import { useMyPermissionKeysQuery } from '@features/authentication';
import { useMyProfileQuery } from '@features/settings-profile';
import { setStateUiReducer } from '@app/store/ui.reducer';

// Styles
import './user-detail.page.scss';

const LIST_PATH = '/admin/users';

// Where Back and the breadcrumb return to: the list URL the user came from (its page, search and filter),
// or the plain list when the detail was opened directly.
const useListPath = () => {
  const { state } = useLocation() as { state: { from?: string } | null };
  return state?.from ?? LIST_PATH;
};

export const UserDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const userId = Number(id);
  const navigate = useNavigate();
  const listPath = useListPath();
  const [t] = useTranslation('user-administration');

  const userQuery = useUserQuery(userId);
  const permissionsQuery = useUserPermissionsQuery(userId);
  const treeQuery = useWorkspaceAdminTreeQuery();
  const rolesQuery = useRolesQuery();
  const queries = [userQuery, permissionsQuery, treeQuery, rolesQuery];

  const isLoading = queries.some((query) => query.isLoading);
  const isError = queries.some((query) => query.isError);
  const retry = () =>
    queries.filter((query) => query.isError).forEach((query) => void query.refetch());

  return (
    <div className="user-detail">
      <BreadcrumbComponent
        className="user-detail__breadcrumb"
        items={[
          { title: t('detail.breadcrumbList'), onClick: () => navigate(listPath) },
          { title: userQuery.data?.name ?? t('detail.title') },
        ]}
      />
      {isLoading && <SkeletonComponent variant="detail" />}
      {!isLoading && isError && (
        <div className="user-detail__error">
          <p className="user-detail__error-text">{t('detail.loadErrorMessage')}</p>
          <ButtonComponent color="primary" variant="outlined" onClick={retry}>
            {t('detail.retryButton')}
          </ButtonComponent>
        </div>
      )}
      {userQuery.data && permissionsQuery.data && treeQuery.data && rolesQuery.data && (
        <UserEditor
          user={userQuery.data}
          userPermissions={permissionsQuery.data}
          workspaceTree={treeQuery.data}
          roles={rolesQuery.data}
        />
      )}
    </div>
  );
};

interface UserEditorProps {
  user: UserListItemDto;
  userPermissions: UserPermissionsDto;
  workspaceTree: WorkspaceAdminTreeItem[];
  roles: RoleDto[];
}

interface PermissionsDraft {
  roleId: number | null;
  selection: PermissionsSelection;
}

// Mounted only once the four queries resolved, so the drafts start from real data without a sync effect
// (react-hooks/set-state-in-effect). One Save button sends only the parts that changed (spec Flow 21).
function UserEditor({ user, userPermissions, workspaceTree, roles }: UserEditorProps) {
  const navigate = useNavigate();
  const listPath = useListPath();
  const dispatch = useDispatch();
  const [t] = useTranslation('user-administration');
  const adminUpdateMutation = useAdminUpdateUserMutation();
  const assignPermissionsMutation = useAssignUserPermissionsMutation();

  const roleDefaultsOf = (roleId: number | null) =>
    roles.find((role) => role.id === roleId)?.permissionIds ?? [];

  const initialPermissions = (): PermissionsDraft => ({
    roleId: userPermissions.roleId,
    selection: createUserSelection(
      roleDefaultsOf(userPermissions.roleId),
      userPermissions.overrides
    ),
  });

  // What is saved on the server right now: the drafts are compared against it to know what to send.
  const [savedUser, setSavedUser] = useState<UserBasicInfoFormValues>({
    name: user.name,
    nickName: user.nickName,
    email: user.email,
    isState: user.isState,
  });
  const [savedPermissions, setSavedPermissions] = useState<PermissionsDraft>(initialPermissions);
  const [permissions, setPermissions] = useState<PermissionsDraft>(initialPermissions);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { data: permissionKeys } = useMyPermissionKeysQuery();
  const canEditUsers = permissionKeys?.has(USERS_EDIT_PERMISSION_KEY) ?? false;
  const canDeleteUsers = permissionKeys?.has(USERS_DELETE_PERMISSION_KEY) ?? false;
  const { data: myProfile } = useMyProfileQuery(canDeleteUsers);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const formik = useFormik<UserBasicInfoFormValues>({
    initialValues: savedUser,
    validationSchema: validateUserBasicInfoSchema,
    onSubmit: () => setIsConfirmOpen(true),
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === permissions.roleId),
    [roles, permissions.roleId]
  );

  const basicChanges = getBasicInfoChanges(savedUser, values);
  const permissionsChanged =
    permissions.roleId !== savedPermissions.roleId ||
    !isSameSelection(permissions.selection, savedPermissions.selection);

  const notify = (type: 'success' | 'error' | 'info', description: string, message?: string) =>
    dispatch(
      setStateUiReducer('notificationAlert', {
        type,
        description,
        ...(message !== undefined && { message }),
      })
    );

  const handleSaveClick = () => {
    if (!basicChanges && !permissionsChanged) {
      notify('info', t('detail.noChangesMessage'));
      return;
    }
    // Validation runs through Formik; the confirm modal opens from onSubmit only when the form is valid.
    formik.handleSubmit();
  };

  const handleConfirm = async () => {
    setIsSaving(true);
    try {
      if (basicChanges) await adminUpdateMutation.mutateAsync({ id: user.id, body: basicChanges });
      if (permissionsChanged && permissions.roleId !== null) {
        await assignPermissionsMutation.mutateAsync({
          userId: user.id,
          body: { roleId: permissions.roleId, overrides: toOverridesDto(permissions.selection) },
        });
      }
      const nextSaved = {
        ...values,
        name: values.name.trim(),
        nickName: values.nickName.trim(),
        email: values.email.trim(),
      };
      setSavedUser(nextSaved);
      formik.resetForm({ values: nextSaved });
      setSavedPermissions(permissions);
      notify('success', t('detail.updateSuccessMessage'));
    } catch (error) {
      const apiError = error as { message?: string; description?: string };
      notify('error', apiError?.description ?? t('detail.updateErrorMessage'), apiError?.message);
    } finally {
      setIsSaving(false);
      setIsConfirmOpen(false);
    }
  };

  const handleRoleChange = (role: RoleDto) =>
    setPermissions((current) => ({
      roleId: role.id,
      selection: changeRole(current.selection, role.permissionIds),
    }));

  const renderField = (
    field: 'name' | 'nickName' | 'email',
    labelKey: string,
    placeholderKey: string
  ) => {
    const error = touched[field] && errors[field] ? errors[field] : undefined;
    return (
      <label className="user-detail__field" htmlFor={`user-${field}`}>
        <span className="user-detail__field-label">
          {t(labelKey)}
          <span className="user-detail__field-required">*</span>
        </span>
        <InputMainComponent
          id={`user-${field}`}
          height="md"
          value={values[field]}
          placeholder={t(placeholderKey)}
          status={error ? 'error' : ''}
          disabled={isSaving}
          onChange={(event) => setFieldValue(field, event.target.value)}
          onBlur={() => setFieldTouched(field, true)}
        />
        <span className="user-detail__field-error">{error}</span>
      </label>
    );
  };

  return (
    <div className="user-detail__container">
      <aside className="user-detail__profile">
        <UserAvatarComponent
          userId={user.id}
          avatarFileId={user.avatarFileId}
          name={values.name}
          size={80}
        />
        {canEditUsers && user.avatarFileId !== null && (
          <AdminRemovePhotoComponent userId={user.id} onNotify={notify} />
        )}
        <div className="user-detail__identity">
          <span className="user-detail__identity-name">{values.name}</span>
          <span className="user-detail__identity-email">{values.email}</span>
          <TagComponent variant={getRoleTagVariant(selectedRole?.key ?? null)}>
            {selectedRole?.label ?? t('detail.noRole')}
          </TagComponent>
        </div>
        <label className="user-detail__access" htmlFor="user-access">
          <span>{t('detail.activeLabel')}</span>
          <SwitchComponent
            id="user-access"
            checked={values.isState}
            disabled={isSaving}
            onChange={(checked) => setFieldValue('isState', checked)}
          />
        </label>
      </aside>

      <section className="user-detail__body">
        <header className="user-detail__header">
          <h1 className="user-detail__title">{t('detail.title')}</h1>
          <p className="user-detail__description">{t('detail.description')}</p>
        </header>

        <div className="user-detail__section">
          <h2 className="user-detail__section-title">{t('detail.basicInfoTitle')}</h2>
          <div className="user-detail__fields">
            {renderField('name', 'detail.nameLabel', 'detail.namePlaceholder')}
            {renderField('nickName', 'detail.nickNameLabel', 'detail.nickNamePlaceholder')}
            {renderField('email', 'detail.emailLabel', 'detail.emailPlaceholder')}
          </div>
        </div>

        <hr className="user-detail__divider" />

        <div className="user-detail__section">
          <div className="user-detail__section-header">
            <h2 className="user-detail__section-title">{t('detail.roleTitle')}</h2>
            <p className="user-detail__section-description">{t('detail.roleDescription')}</p>
          </div>
          {/* D1: exactly one role per user, so single-choice cards instead of se-21's multi-select. */}
          <div className="user-detail__roles" role="radiogroup" aria-label={t('detail.roleTitle')}>
            {roles.map((role) => {
              const isSelected = role.id === permissions.roleId;
              return (
                <label
                  key={role.id}
                  className={`user-detail__role${isSelected ? ' user-detail__role--selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="user-role"
                    className="user-detail__role-input"
                    checked={isSelected}
                    disabled={isSaving}
                    onChange={() => handleRoleChange(role)}
                  />
                  <span className="user-detail__role-text">
                    <span className="user-detail__role-label">{role.label}</span>
                    <span className="user-detail__role-count">
                      {t('detail.rolePermissionsCount', { count: role.permissionIds.length })}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <hr className="user-detail__divider" />

        <div className="user-detail__section">
          <div className="user-detail__section-header">
            <h2 className="user-detail__section-title">{t('detail.permissionsTitle')}</h2>
            <p className="user-detail__section-description">{t('detail.permissionsDescription')}</p>
          </div>
          {permissions.roleId === null ? (
            <p className="user-detail__hint">{t('detail.noRoleHint')}</p>
          ) : (
            <PermissionsEditorComponent
              workspaceTree={workspaceTree}
              value={permissions.selection}
              disabled={isSaving}
              onChange={(selection) => setPermissions((current) => ({ ...current, selection }))}
            />
          )}
        </div>

        <div className="user-detail__actions">
          {canDeleteUsers && user.id !== myProfile?.id && (
            <ButtonComponent
              danger
              variant="outlined"
              className="user-detail__delete"
              icon={<FiTrash2 />}
              disabled={isSaving}
              onClick={() => setIsDeleteOpen(true)}
            >
              {t('delete.confirm')}
            </ButtonComponent>
          )}
          <ButtonComponent
            color="primary"
            variant="outlined"
            icon={<FiChevronLeft />}
            disabled={isSaving}
            onClick={() => navigate(listPath)}
          >
            {t('detail.backButton')}
          </ButtonComponent>
          <ButtonComponent
            type="primary"
            icon={<FiSave />}
            loading={isSaving}
            onClick={handleSaveClick}
          >
            {t('detail.saveButton')}
          </ButtonComponent>
        </div>
      </section>

      {isDeleteOpen && (
        <DeleteUserModal
          user={user}
          onClose={() => setIsDeleteOpen(false)}
          onDeleted={() => {
            notify('success', t('delete.success'));
            navigate(listPath);
          }}
        />
      )}

      <ModalComponent
        centered
        open={isConfirmOpen}
        footer={null}
        closable={false}
        width={420}
        mask={{ closable: !isSaving }}
        onCancel={() => !isSaving && setIsConfirmOpen(false)}
      >
        <div className="user-detail__confirm">
          <p className="user-detail__confirm-text">{t('detail.confirmMessage')}</p>
          <div className="user-detail__confirm-actions">
            <ButtonComponent
              color="primary"
              variant="outlined"
              disabled={isSaving}
              onClick={() => setIsConfirmOpen(false)}
            >
              {t('detail.cancelButton')}
            </ButtonComponent>
            <ButtonComponent type="primary" loading={isSaving} onClick={handleConfirm}>
              {t('detail.confirmButton')}
            </ButtonComponent>
          </div>
        </div>
      </ModalComponent>
    </div>
  );
}
