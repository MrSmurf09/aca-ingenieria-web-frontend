// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { CatalogCardList, FormField, LoadError } from './catalog.components';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';
import { COMPACT_MAX_WIDTH, useCatalogNotify } from './catalog.hooks';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import { FiEdit2 } from 'react-icons/fi';

// Features
import {
  useCatalogActionsQuery,
  useUpdateActionMutation,
  validateActionSchema,
} from '@features/user-administration';
import type { CatalogActionDto } from '@features/user-administration';

// Types
import type { TableColumnsType } from 'antd';

// Actions are created and deactivated in the database (D13): a client only renames one; its key stays hidden.
export const CatalogActionsTab = ({ canManage }: { canManage: boolean }) => {
  const [t] = useTranslation('user-administration');
  const { widthSize } = useDimensions();
  const actionsQuery = useCatalogActionsQuery();
  const [editing, setEditing] = useState<CatalogActionDto | null>(null);

  if (actionsQuery.isLoading)
    return <SkeletonComponent variant={widthSize <= COMPACT_MAX_WIDTH ? 'cards' : 'table'} />;
  if (!actionsQuery.data) return <LoadError onRetry={() => void actionsQuery.refetch()} />;
  const actions = [...actionsQuery.data].sort((a, b) => a.id - b.id);

  const renderName = (action: CatalogActionDto) => (
    <span className="catalog__name-label">{action.label}</span>
  );

  const renderStatus = (isActive: boolean) => (
    <TagComponent variant={isActive ? 'success' : 'danger'}>
      {t(isActive ? 'catalog.common.active' : 'catalog.common.inactive')}
    </TagComponent>
  );

  const renderActions = (action: CatalogActionDto) =>
    canManage ? (
      <div className="catalog__row-actions">
        <ButtonComponent
          color="primary"
          variant="outlined"
          size="small"
          icon={<FiEdit2 />}
          aria-label={`${t('catalog.common.edit')} ${action.label}`}
          onClick={() => setEditing(action)}
        />
      </div>
    ) : undefined;

  const columns: TableColumnsType<CatalogActionDto> = [
    { title: t('catalog.common.label'), key: 'name', render: (_, action) => renderName(action) },
    {
      title: t('catalog.common.status'),
      dataIndex: 'isActive',
      key: 'isActive',
      align: 'center',
      width: 120,
      render: renderStatus,
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            align: 'right' as const,
            width: 70,
            render: (_: unknown, action: CatalogActionDto) => renderActions(action),
          },
        ]
      : []),
  ];

  return (
    <div className="catalog__tab">
      {widthSize <= COMPACT_MAX_WIDTH ? (
        <CatalogCardList
          items={actions.map((action) => ({
            key: action.id,
            title: renderName(action),
            fields: [{ label: t('catalog.common.status'), value: renderStatus(action.isActive) }],
            actions: renderActions(action),
          }))}
        />
      ) : (
        <TableComponent<CatalogActionDto> rowKey="id" columns={columns} dataSource={actions} />
      )}
      <ActionFormModal action={editing} onClose={() => setEditing(null)} />
    </div>
  );
};

function ActionFormModal({
  action,
  onClose,
}: {
  action: CatalogActionDto | null;
  onClose: () => void;
}) {
  const [t] = useTranslation('user-administration');
  const notify = useCatalogNotify();
  const updateMutation = useUpdateActionMutation();

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: { label: action?.label ?? '' },
    validationSchema: validateActionSchema,
    onSubmit: async (values) => {
      if (!action) return;
      try {
        await updateMutation.mutateAsync({ id: action.id, body: { label: values.label.trim() } });
        notify.success();
        onClose();
      } catch (error) {
        notify.error(error);
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched, isSubmitting } = formik;

  return (
    <ModalComponent
      centered
      width={420}
      title={t('catalog.actions.editTitle')}
      open={action !== null}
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
            form="action-form"
            loading={isSubmitting}
          >
            {t('catalog.common.save')}
          </ButtonComponent>
        </>
      }
    >
      <form id="action-form" className="catalog__form" onSubmit={formik.handleSubmit}>
        <FormField
          id="action-label"
          label={t('catalog.common.label')}
          required
          error={touched.label && errors.label ? errors.label : undefined}
        >
          <InputMainComponent
            id="action-label"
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
