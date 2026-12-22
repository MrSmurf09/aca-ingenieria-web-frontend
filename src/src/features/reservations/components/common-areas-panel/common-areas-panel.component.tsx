// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { SwitchComponent } from '@shared/ui/switch/switch.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';

// Api
import {
  useCommonAreasQuery,
  useRemoveCommonAreaMutation,
  useSaveCommonAreaMutation,
} from '../../api/reservations.queries';

// Types
import type { CommonAreaBodyDto, CommonAreaDto } from '../../types';

const EMPTY: CommonAreaBodyDto = {
  name: '',
  description: '',
  capacity: 10,
  openTime: '08:00',
  closeTime: '20:00',
  requiresApproval: true,
  isActive: true,
};

const AreaForm = ({ area, onClose }: { area: CommonAreaDto | null; onClose: () => void }) => {
  const [t] = useTranslation('reservations');
  const save = useSaveCommonAreaMutation();
  const [values, setValues] = useState<CommonAreaBodyDto>(() => {
    if (!area) return EMPTY;
    const { name, description, capacity, openTime, closeTime, requiresApproval, isActive } = area;
    return { name, description, capacity, openTime, closeTime, requiresApproval, isActive };
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const set = <K extends keyof CommonAreaBodyDto>(key: K, value: CommonAreaBodyDto[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const isComplete = values.name.trim() !== '' && values.capacity > 0;

  const submit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!isComplete) return;
    setErrorMessage(null);
    try {
      await save.mutateAsync({
        id: area?.id ?? null,
        body: { ...values, name: values.name.trim() },
      });
      onClose();
    } catch (error) {
      setErrorMessage((error as { message?: string }).message ?? t('form.genericError'));
    }
  };

  const field = (key: 'name' | 'description' | 'openTime' | 'closeTime', type = 'text') => (
    <label className="flex flex-col gap-1.5" htmlFor={`area-${key}`}>
      <span className="font-semibold">{t(`areaForm.${key}`)}</span>
      <InputMainComponent
        id={`area-${key}`}
        type={type}
        height="md"
        value={values[key]}
        onChange={(event) => set(key, event.target.value)}
      />
    </label>
  );

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t(area ? 'areaForm.editTitle' : 'areaForm.createTitle')}
      footer={null}
      onCancel={onClose}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        {field('name')}
        {field('description')}
        <label className="flex flex-col gap-1.5" htmlFor="area-capacity">
          <span className="font-semibold">{t('areaForm.capacity')}</span>
          <InputMainComponent
            id="area-capacity"
            type="number"
            min={1}
            height="md"
            value={values.capacity || ''}
            onChange={(event) => set('capacity', Number(event.target.value))}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {field('openTime', 'time')}
          {field('closeTime', 'time')}
        </div>
        {(['requiresApproval', 'isActive'] as const).map((key) => (
          <div className="flex items-center justify-between gap-3" key={key}>
            <span className="font-semibold">{t(`areaForm.${key}`)}</span>
            <SwitchComponent
              aria-label={t(`areaForm.${key}`)}
              checked={values[key]}
              onChange={(checked) => set(key, checked)}
            />
          </div>
        ))}
        {errorMessage && (
          <p className="reservations__field-error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <ButtonComponent color="primary" variant="outlined" onClick={onClose}>
            {t('form.cancel')}
          </ButtonComponent>
          <ButtonComponent
            type="primary"
            htmlType="submit"
            disabled={!isComplete}
            loading={save.isPending}
          >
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
  // `undefined` keeps the form closed; `null` opens it empty.
  const [editing, setEditing] = useState<CommonAreaDto | null | undefined>(undefined);
  const [removing, setRemoving] = useState<CommonAreaDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirmRemove = async () => {
    setErrorMessage(null);
    try {
      await remove.mutateAsync(removing!.id);
      setRemoving(null);
    } catch (error) {
      setErrorMessage((error as { message?: string }).message ?? t('form.genericError'));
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
        <ModalComponent
          centered
          open
          width={420}
          title={t('areas.deleteTitle')}
          footer={null}
          onCancel={() => setRemoving(null)}
        >
          <div className="flex flex-col gap-4">
            <p>{t('areas.deleteMessage', { name: removing.name })}</p>
            {errorMessage && (
              <p className="reservations__field-error" role="alert">
                {errorMessage}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <ButtonComponent color="primary" variant="outlined" onClick={() => setRemoving(null)}>
                {t('form.cancel')}
              </ButtonComponent>
              <ButtonComponent
                danger
                type="primary"
                loading={remove.isPending}
                onClick={() => void confirmRemove()}
              >
                {t('areas.delete')}
              </ButtonComponent>
            </div>
          </div>
        </ModalComponent>
      )}
    </div>
  );
};
