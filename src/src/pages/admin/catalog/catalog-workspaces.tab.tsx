// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { CatalogCardList, FormField, LoadError } from './catalog.components';

// Constants
import {
  NAV_ICON_FALLBACK,
  NAV_ICONS,
} from '@shared/lib/core/constants/navigation/nav-icons.const';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { COMPACT_MAX_WIDTH, useCatalogNotify } from './catalog.hooks';

// Libraries
import { useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import { FiEdit2 } from 'react-icons/fi';

// Features
import {
  buildWorkspaceTreeRows,
  flattenWorkspaceTree,
  toUpdateWorkspaceDto,
  toWorkspaceFormValues,
  useCatalogWorkspacesQuery,
  useUpdateWorkspaceMutation,
  validateWorkspaceSchema,
} from '@features/user-administration';
import type {
  CatalogWorkspaceDto,
  WorkspaceFormValues,
  WorkspaceTreeRow,
} from '@features/user-administration';

// Types
import type { TableColumnsType } from 'antd';

const renderIcon = (icon: string | null) => {
  const Icon = NAV_ICONS[icon as keyof typeof NAV_ICONS] ?? NAV_ICON_FALLBACK;
  return (
    <span className="catalog__icon">
      <Icon />
      {icon && <span>{icon}</span>}
    </span>
  );
};

// Modules are created, moved and deactivated in the database (D13): a client only sees and edits what it
// understands — the name, the icon and the menu group.
export const CatalogWorkspacesTab = ({ canManage }: { canManage: boolean }) => {
  const [t] = useTranslation('user-administration');
  const { widthSize } = useDimensions();
  const workspacesQuery = useCatalogWorkspacesQuery();
  const [editing, setEditing] = useState<CatalogWorkspaceDto | null>(null);

  const treeRows = useMemo(
    () => buildWorkspaceTreeRows(workspacesQuery.data ?? []),
    [workspacesQuery.data]
  );

  if (workspacesQuery.isLoading)
    return <SkeletonComponent variant={widthSize <= COMPACT_MAX_WIDTH ? 'cards' : 'table'} />;
  if (workspacesQuery.isError) return <LoadError onRetry={() => void workspacesQuery.refetch()} />;

  const groupLabel = (group: number) =>
    t(group === 1 ? 'catalog.workspaces.groupConfiguration' : 'catalog.workspaces.groupMain');

  const renderStatus = (isActive: boolean) => (
    <TagComponent variant={isActive ? 'success' : 'danger'}>
      {t(isActive ? 'catalog.common.active' : 'catalog.common.inactive')}
    </TagComponent>
  );

  const renderName = (workspace: CatalogWorkspaceDto) => (
    <span className="catalog__name-label">{workspace.label}</span>
  );

  const renderActions = (workspace: CatalogWorkspaceDto) =>
    canManage ? (
      <div className="catalog__row-actions">
        <ButtonComponent
          color="primary"
          variant="outlined"
          size="small"
          icon={<FiEdit2 />}
          aria-label={`${t('catalog.common.edit')} ${workspace.label}`}
          onClick={() => setEditing(workspace)}
        />
      </div>
    ) : undefined;

  const columns: TableColumnsType<WorkspaceTreeRow> = [
    { title: t('catalog.common.label'), key: 'name', render: (_, row) => renderName(row) },
    { title: t('catalog.workspaces.icon'), dataIndex: 'icon', key: 'icon', render: renderIcon },
    { title: t('catalog.workspaces.group'), dataIndex: 'group', key: 'group', render: groupLabel },
    {
      title: t('catalog.common.status'),
      dataIndex: 'isActive',
      key: 'isActive',
      align: 'center',
      width: 110,
      render: renderStatus,
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            align: 'right' as const,
            width: 70,
            render: (_: unknown, row: WorkspaceTreeRow) => renderActions(row),
          },
        ]
      : []),
  ];

  return (
    <div className="catalog__tab">
      {widthSize <= COMPACT_MAX_WIDTH ? (
        <CatalogCardList
          items={flattenWorkspaceTree(treeRows).map(({ workspace, depth }) => ({
            key: workspace.id,
            depth,
            title: renderName(workspace),
            fields: [
              { label: t('catalog.workspaces.icon'), value: renderIcon(workspace.icon) },
              { label: t('catalog.workspaces.group'), value: groupLabel(workspace.group) },
              { label: t('catalog.common.status'), value: renderStatus(workspace.isActive) },
            ],
            actions: renderActions(workspace),
          }))}
        />
      ) : (
        <TableComponent<WorkspaceTreeRow>
          rowKey="id"
          columns={columns}
          dataSource={treeRows}
          expandable={{ defaultExpandAllRows: true }}
          scroll={{ x: 'max-content' }}
        />
      )}
      <WorkspaceFormModal workspace={editing} onClose={() => setEditing(null)} />
    </div>
  );
};

interface WorkspaceFormModalProps {
  workspace: CatalogWorkspaceDto | null;
  onClose: () => void;
}

function WorkspaceFormModal({ workspace, onClose }: WorkspaceFormModalProps) {
  const [t] = useTranslation('user-administration');
  const notify = useCatalogNotify();
  const updateMutation = useUpdateWorkspaceMutation();

  const formik = useFormik<WorkspaceFormValues>({
    enableReinitialize: true,
    initialValues: toWorkspaceFormValues(workspace ?? undefined),
    validationSchema: validateWorkspaceSchema,
    onSubmit: async (values) => {
      if (!workspace) return;
      try {
        await updateMutation.mutateAsync({ id: workspace.id, body: toUpdateWorkspaceDto(values) });
        notify.success();
        onClose();
      } catch (error) {
        notify.error(error);
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched, isSubmitting } = formik;

  const iconOptions = Object.keys(NAV_ICONS).map((icon) => ({
    label: renderIcon(icon),
    value: icon,
  }));

  return (
    <ModalComponent
      centered
      width={420}
      title={t('catalog.workspaces.editTitle')}
      open={workspace !== null}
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
          <ButtonComponent
            type="primary"
            htmlType="submit"
            form="workspace-form"
            loading={isSubmitting}
          >
            {t('catalog.common.save')}
          </ButtonComponent>
        </>
      }
    >
      <form id="workspace-form" className="catalog__form" onSubmit={formik.handleSubmit}>
        <FormField
          id="workspace-label"
          label={t('catalog.common.label')}
          required
          error={touched.label && errors.label ? errors.label : undefined}
        >
          <InputMainComponent
            id="workspace-label"
            height="md"
            value={values.label}
            disabled={isSubmitting}
            onChange={(event) => setFieldValue('label', event.target.value)}
            onBlur={() => setFieldTouched('label', true)}
          />
        </FormField>
        <FormField id="workspace-icon" label={t('catalog.workspaces.icon')}>
          <SelectMainComponent
            id="workspace-icon"
            height="md"
            allowClear
            value={values.icon || undefined}
            options={iconOptions}
            disabled={isSubmitting}
            onChange={(value) => setFieldValue('icon', (value as string | undefined) ?? '')}
          />
        </FormField>
        <FormField id="workspace-group" label={t('catalog.workspaces.group')} required>
          <SelectMainComponent
            id="workspace-group"
            height="md"
            value={values.group}
            options={[
              { label: t('catalog.workspaces.groupMain'), value: 0 },
              { label: t('catalog.workspaces.groupConfiguration'), value: 1 },
            ]}
            disabled={isSubmitting}
            onChange={(value) => setFieldValue('group', value)}
          />
        </FormField>
      </form>
    </ModalComponent>
  );
}
