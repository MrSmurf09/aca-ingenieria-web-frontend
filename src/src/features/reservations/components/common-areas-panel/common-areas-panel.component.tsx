// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ConfirmModalComponent } from '@shared/ui/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputNumberComponent } from '@shared/ui/inputs/input-number/input-number.component';
import { InputTextAreaComponent } from '@shared/ui/inputs/input-textarea/input-textarea.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { SwitchComponent } from '@shared/ui/switch/switch.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import * as yup from 'yup';

// Api
import {
  useCommonAreasQuery,
  useRemoveCommonAreaMutation,
  useSaveCommonAreaMutation,
} from '../../api/reservations.queries';

// Types
import type { CommonAreaDto } from '../../types';

// Same limits as the API.
const NAME_MAX = 80;
const DESCRIPTION_MAX = 300;
const CAPACITY_MAX = 1000;

const AreaForm = ({ area, onClose }: { area: CommonAreaDto | null; onClose: () => void }) => {
  const [t] = useTranslation('reservations');
  const save = useSaveCommonAreaMutation();
  const notify = useNotify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      name: area?.name ?? '',
      description: area?.description ?? '',
      capacity: area?.capacity ?? (null as number | null),
      openTime: area?.openTime ?? '08:00',
      closeTime: area?.closeTime ?? '20:00',
      requiresApproval: area?.requiresApproval ?? true,
      isActive: area?.isActive ?? true,
    },
    validationSchema: yup.object({
      name: yup.string().trim().required(t('form.required')).max(NAME_MAX, t('form.tooLong')),
      description: yup.string().max(DESCRIPTION_MAX, t('form.tooLong')),
      capacity: yup
        .number()
        .typeError(t('form.required'))
        .required(t('form.required'))
        .integer(t('areaForm.capacityRange'))
        .min(1, t('areaForm.capacityRange'))
        .max(CAPACITY_MAX, t('areaForm.capacityRange')),
      openTime: yup.string().required(t('form.required')),
      closeTime: yup
        .string()
        .required(t('form.required'))
        .test('after', t('areaForm.closeAfterOpen'), function after(value) {
          const open = this.parent.openTime as string;
          return !value || !open || value > open;
        }),
    }),
    onSubmit: async ({ capacity, name, ...values }) => {
      setErrorMessage(null);
      try {
        await save.mutateAsync({
          id: area?.id ?? null,
          body: { ...values, name: name.trim(), capacity: capacity! },
        });
        notify.success(t('toast.areaSaved'));
        onClose();
      } catch (error) {
        setErrorMessage(errorText(error, t('form.genericError')));
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;
  const errorOf = (field: 'name' | 'description' | 'capacity' | 'openTime' | 'closeTime') =>
    touched[field] && errors[field] ? errors[field] : undefined;

  const timeField = (key: 'openTime' | 'closeTime') => (
    <label className="flex flex-col gap-1.5" htmlFor={`area-${key}`}>
      <span className="font-semibold">{t(`areaForm.${key}`)}</span>
      <InputMainComponent
        id={`area-${key}`}
        type="time"
        height="md"
        value={values[key]}
        status={errorOf(key) ? 'error' : ''}
        onChange={(event) => setFieldValue(key, event.target.value)}
        onBlur={() => setFieldTouched(key, true)}
      />
      <span className="reservations__field-error">{errorOf(key)}</span>
    </label>
  );

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t(area ? 'areaForm.editTitle' : 'areaForm.createTitle')}
      footer={null}
      onCancel={() => !save.isPending && onClose()}
    >
      <form className="flex flex-col gap-2" onSubmit={formik.handleSubmit} noValidate>
        <label className="flex flex-col gap-1.5" htmlFor="area-name">
          <span className="font-semibold">{t('areaForm.name')}</span>
          <InputMainComponent
            id="area-name"
            height="md"
            maxLength={NAME_MAX}
            showCount
            value={values.name}
            status={errorOf('name') ? 'error' : ''}
            onChange={(event) => setFieldValue('name', event.target.value)}
            onBlur={() => setFieldTouched('name', true)}
          />
          <span className="reservations__field-error">{errorOf('name')}</span>
        </label>
        <label className="flex flex-col gap-1.5" htmlFor="area-description">
          <span className="font-semibold">{t('areaForm.description')}</span>
          <InputTextAreaComponent
            id="area-description"
            rows={3}
            maxLength={DESCRIPTION_MAX}
            showCount
            value={values.description}
            status={errorOf('description') ? 'error' : ''}
            onChange={(event) => setFieldValue('description', event.target.value)}
            onBlur={() => setFieldTouched('description', true)}
          />
          <span className="reservations__field-error">{errorOf('description')}</span>
        </label>
        <label className="flex flex-col gap-1.5" htmlFor="area-capacity">
          <span className="font-semibold">{t('areaForm.capacity')}</span>
          <InputNumberComponent
            id="area-capacity"
            className="!w-full"
            min={1}
            max={CAPACITY_MAX}
            value={values.capacity}
            status={errorOf('capacity') ? 'error' : ''}
            onChange={(value) => setFieldValue('capacity', value)}
            onBlur={() => setFieldTouched('capacity', true)}
          />
          <span className="reservations__field-error">{errorOf('capacity')}</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {timeField('openTime')}
          {timeField('closeTime')}
        </div>
        {(['requiresApproval', 'isActive'] as const).map((key) => (
          <div className="flex items-center justify-between gap-3" key={key}>
            <span className="font-semibold">{t(`areaForm.${key}`)}</span>
            <SwitchComponent
              aria-label={t(`areaForm.${key}`)}
              checked={values[key]}
              onChange={(checked) => setFieldValue(key, checked)}
            />
          </div>
        ))}
        {errorMessage && (
          <p className="reservations__field-error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="mt-3 flex justify-end gap-3">
          <ButtonComponent color="primary" variant="outlined" onClick={onClose}>
            {t('form.cancel')}
          </ButtonComponent>
          <ButtonComponent type="primary" htmlType="submit" loading={save.isPending}>
            {t('form.save')}
          </ButtonComponent>
        </div>
      </form>
    </ModalComponent>
  );
};

export const CommonAreasPanel = ({ can }: { can: (action: string) => boolean }) => {
  const [t] = useTranslation('reservations');
  const { data: areas = [], isLoading } = useCommonAreasQuery();
  const remove = useRemoveCommonAreaMutation();
  const notify = useNotify();
  // `undefined` keeps the form closed; `null` opens it empty.
  const [editing, setEditing] = useState<CommonAreaDto | null | undefined>(undefined);
  const [removing, setRemoving] = useState<CommonAreaDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirmRemove = async () => {
    setErrorMessage(null);
    try {
      await remove.mutateAsync(removing!.id);
      notify.success(t('toast.areaRemoved'));
      setRemoving(null);
    } catch (error) {
      setErrorMessage(errorText(error, t('form.genericError')));
    }
  };

  if (isLoading) return <SkeletonComponent variant="cards" rows={3} />;

  return (
    <div className="flex flex-col gap-4">
      {can('CREATE') && (
        <div className="flex justify-end">
          <ButtonComponent type="primary" icon={<FiPlus />} onClick={() => setEditing(null)}>
            {t('areas.create')}
          </ButtonComponent>
        </div>
      )}
      {areas.length === 0 && <EmptyStateComponent description={t('areas.empty')} />}
      <ul className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => (
          <li className="reservations__card-item" key={area.id}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="reservations__area-name">{area.name}</h2>
              {!area.isActive && (
                <TagComponent variant="danger">{t('areas.inactive')}</TagComponent>
              )}
            </div>
            {area.description && <p className="reservations__muted">{area.description}</p>}
            <p>{t('areas.hours', { open: area.openTime, close: area.closeTime })}</p>
            <p>{t('areas.capacity', { count: area.capacity })}</p>
            <p className="reservations__muted">
              {t(area.requiresApproval ? 'areas.approval' : 'areas.direct')}
            </p>
            <div className="mt-auto flex justify-end gap-2">
              {can('EDIT') && (
                <ButtonComponent
                  color="primary"
                  variant="outlined"
                  icon={<FiEdit2 />}
                  aria-label={t('areas.editOf', { name: area.name })}
                  onClick={() => setEditing(area)}
                />
              )}
              {can('DELETE') && (
                <ButtonComponent
                  color="danger"
                  variant="outlined"
                  icon={<FiTrash2 />}
                  aria-label={t('areas.deleteOf', { name: area.name })}
                  onClick={() => {
                    setErrorMessage(null);
                    setRemoving(area);
                  }}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      {editing !== undefined && <AreaForm area={editing} onClose={() => setEditing(undefined)} />}
      {removing && (
        <ConfirmModalComponent
          title={t('areas.deleteTitle')}
          message={t('areas.deleteMessage', { name: removing.name })}
          confirmLabel={t('areas.delete')}
          loading={remove.isPending}
          errorMessage={errorMessage}
          onConfirm={() => void confirmRemove()}
          onCancel={() => setRemoving(null)}
        />
      )}
    </div>
  );
};
