// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { CatalogCardList, ConfirmModal, FormField, LoadError } from './catalog.components';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { COMPACT_MAX_WIDTH, useCatalogNotify } from './catalog.hooks';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import { FiChevronLeft, FiEdit2, FiPlus, FiSave, FiShield } from 'react-icons/fi';

// Features
import {
  ADMIN_ROLE_KEY,
  PermissionsEditorComponent,
  getRemovedCatalogPermissions,
  getRoleTagVariant,
  isSameSelection,
  toGrantedIds,
  useAssignRolePermissionsMutation,
  useCreateRoleMutation,
  useRolesQuery,
  useUpdateRoleMutation,
  useWorkspaceAdminTreeQuery,
  validateRoleSchema,
} from '@features/user-administration';
import type {
  PermissionsSelection,
  RoleDto,
  WorkspaceAdminTreeItem,
} from '@features/user-administration';

// Types
import type { TableColumnsType } from 'antd';

interface CatalogTabProps {
  canManage: boolean;
}

type RoleForm = { mode: 'create' } | { mode: 'edit'; role: RoleDto } | null;

export const CatalogRolesTab = ({ canManage }: CatalogTabProps) => {
  const [t] = useTranslation('user-administration');
  const { widthSize } = useDimensions();
  const rolesQuery = useRolesQuery();
  const treeQuery = useWorkspaceAdminTreeQuery();
  const [form, setForm] = useState<RoleForm>(null);
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null);

  if (rolesQuery.isLoading || treeQuery.isLoading)
    return <SkeletonComponent variant={widthSize <= COMPACT_MAX_WIDTH ? 'cards' : 'table'} />;
  if (!rolesQuery.data || !treeQuery.data) {
    return (
      <LoadError
        onRetry={() => {
          void rolesQuery.refetch();
          void treeQuery.refetch();
        }}
      />
    );
  }

  const roles = rolesQuery.data;
  const editingRole = roles.find((role) => role.id === editingRoleId);
  if (editingRole) {
    return (
      <RolePermissionsEditor
        // A fresh editor per role, so its drafts always start from that role's saved set.
        key={editingRole.id}
        role={editingRole}
        workspaceTree={treeQuery.data}
        canManage={canManage}
        onBack={() => setEditingRoleId(null)}
      />
    );
  }

  const renderRole = (role: RoleDto) => (
    <div className="catalog__name">
      <TagComponent variant={getRoleTagVariant(role.key)}>{role.label}</TagComponent>
      <code className="catalog__key">{role.key}</code>
    </div>
  );

  const renderActions = (role: RoleDto) => (
    <div className="catalog__row-actions">
      <ButtonComponent
        color="primary"
        variant="outlined"
        size="small"
        icon={<FiShield />}
        onClick={() => setEditingRoleId(role.id)}
      >
        {t('catalog.roles.permissionsButton')}
      </ButtonComponent>
      {canManage && (
        <ButtonComponent
          color="primary"
          variant="outlined"
          size="small"
          icon={<FiEdit2 />}
          aria-label={`${t('catalog.common.edit')} ${role.label}`}
          onClick={() => setForm({ mode: 'edit', role })}
        />
      )}
    </div>
  );

  const columns: TableColumnsType<RoleDto> = [
    { title: t('catalog.common.label'), key: 'role', render: (_, role) => renderRole(role) },
    {
      title: t('catalog.tabs.permissions'),
      key: 'permissions',
      align: 'center',
      width: 160,
      render: (_, role) =>
        t('catalog.roles.permissionsCount', { count: role.permissionIds.length }),
    },
    {
      title: t('catalog.common.actionsColumn'),
      key: 'actions',
      align: 'right',
      width: 200,
      render: (_, role) => renderActions(role),
    },
  ];

  return (
    <div className="catalog__tab">
      {canManage && (
        <div className="catalog__toolbar">
          <ButtonComponent
            type="primary"
            icon={<FiPlus />}
            onClick={() => setForm({ mode: 'create' })}
          >
            {t('catalog.roles.createTitle')}
          </ButtonComponent>
        </div>
      )}
      {widthSize <= COMPACT_MAX_WIDTH ? (
        <CatalogCardList
          items={roles.map((role) => ({
            key: role.id,
            title: renderRole(role),
            fields: [
              {
                label: t('catalog.tabs.permissions'),
                value: t('catalog.roles.permissionsCount', { count: role.permissionIds.length }),
              },
            ],
            actions: renderActions(role),
          }))}
        />
      ) : (
        <TableComponent<RoleDto> rowKey="id" columns={columns} dataSource={roles} />
      )}
      <RoleFormModal form={form} onClose={() => setForm(null)} />
    </div>
  );
};

function RoleFormModal({ form, onClose }: { form: RoleForm; onClose: () => void }) {
  const [t] = useTranslation('user-administration');
  const notify = useCatalogNotify();
  const createMutation = useCreateRoleMutation();
  const updateMutation = useUpdateRoleMutation();
  const isEdit = form?.mode === 'edit';

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      key: isEdit ? form.role.key : '',
      label: isEdit ? form.role.label : '',
    },
    validationSchema: validateRoleSchema,
    onSubmit: async (values) => {
      try {
        if (isEdit) {
          await updateMutation.mutateAsync({ id: form.role.id, label: values.label.trim() });
        } else {
          await createMutation.mutateAsync({ key: values.key.trim(), label: values.label.trim() });
        }
        notify.success();
        onClose();
      } catch (error) {
        notify.error(error);
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched, isSubmitting } = formik;
  const fieldError = (field: 'key' | 'label') =>
    touched[field] && errors[field] ? errors[field] : undefined;

  return (
    <ModalComponent
      centered
      width={420}
      title={t(isEdit ? 'catalog.roles.editTitle' : 'catalog.roles.createTitle')}
      open={form !== null}
      mask={{ closable: !isSubmitting }}
      onCancel={() => !isSubmitting && onClose()}
      footer={
        <>
          <ButtonComponent
            color="primary"
            variant="outlined"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {t('catalog.common.cancel')}
          </ButtonComponent>
          <ButtonComponent type="primary" htmlType="submit" form="role-form" loading={isSubmitting}>
            {t('catalog.common.save')}
          </ButtonComponent>
        </>
      }
    >
      <form id="role-form" className="catalog__form" onSubmit={formik.handleSubmit}>
        <FormField
          id="role-key"
          label={t('catalog.common.key')}
          required
          error={fieldError('key')}
          hint={isEdit ? t('catalog.common.keyLockedHint') : undefined}
        >
          <InputMainComponent
            id="role-key"
            height="md"
            value={values.key}
            disabled={isEdit || isSubmitting}
            placeholder="auditor"
            onChange={(event) => setFieldValue('key', event.target.value)}
            onBlur={() => setFieldTouched('key', true)}
          />
        </FormField>
        <FormField
          id="role-label"
          label={t('catalog.common.label')}
          required
          error={fieldError('label')}
        >
          <InputMainComponent
            id="role-label"
            height="md"
            value={values.label}
            disabled={isSubmitting}
            onChange={(event) => setFieldValue('label', event.target.value)}
            onBlur={() => setFieldTouched('label', true)}
          />
        </FormField>
      </form>
    </ModalComponent>
  );
}

interface RolePermissionsEditorProps {
  role: RoleDto;
  workspaceTree: WorkspaceAdminTreeItem[];
  canManage: boolean;
  onBack: () => void;
}

// The permissions editor in `role` mode (Flow 21's component), with the same save-and-confirm flow as a user.
function RolePermissionsEditor({
  role,
  workspaceTree,
  canManage,
  onBack,
}: RolePermissionsEditorProps) {
  const [t] = useTranslation('user-administration');
  const notify = useCatalogNotify();
  const assignMutation = useAssignRolePermissionsMutation();

  const initial = (): PermissionsSelection => ({
    mode: 'role',
    granted: new Set(role.permissionIds),
  });
  const [saved, setSaved] = useState<PermissionsSelection>(initial);
  const [selection, setSelection] = useState<PermissionsSelection>(initial);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const removedCatalogPermissions = getRemovedCatalogPermissions(
    workspaceTree,
    toGrantedIds(saved),
    toGrantedIds(selection)
  );
  const confirmMessage =
    role.key === ADMIN_ROLE_KEY && removedCatalogPermissions.length > 0
      ? t('catalog.roles.confirmAdminLockout')
      : t('catalog.roles.confirmSave');

  const handleSaveClick = () => {
    if (isSameSelection(saved, selection)) {
      notify.info(t('catalog.roles.noChanges'));
      return;
    }
    setIsConfirmOpen(true);
  };

  const handleConfirm = async () => {
    try {
      await assignMutation.mutateAsync({ id: role.id, permissionIds: toGrantedIds(selection) });
      setSaved(selection);
      notify.success();
    } catch (error) {
      notify.error(error);
    } finally {
      setIsConfirmOpen(false);
    }
  };

  return (
    <div className="catalog__tab">
      <header className="catalog__section-header">
        <h2 className="catalog__section-title">
          {t('catalog.roles.editorTitle', { role: role.label })}
        </h2>
        <p className="catalog__section-description">{t('catalog.roles.editorDescription')}</p>
      </header>
      <PermissionsEditorComponent
        workspaceTree={workspaceTree}
        value={selection}
        disabled={!canManage || assignMutation.isPending}
        onChange={setSelection}
      />
      <div className="catalog__sticky-actions">
        <ButtonComponent
          color="primary"
          variant="outlined"
          icon={<FiChevronLeft />}
          disabled={assignMutation.isPending}
          onClick={onBack}
        >
          {t('catalog.common.back')}
        </ButtonComponent>
        {canManage && (
          <ButtonComponent
            type="primary"
            icon={<FiSave />}
            loading={assignMutation.isPending}
            onClick={handleSaveClick}
          >
            {t('catalog.common.save')}
          </ButtonComponent>
        )}
      </div>
      <ConfirmModal
        open={isConfirmOpen}
        message={confirmMessage}
        loading={assignMutation.isPending}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
