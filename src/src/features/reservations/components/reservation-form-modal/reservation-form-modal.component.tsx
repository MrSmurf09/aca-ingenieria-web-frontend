// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { DatePickerComponent } from '@shared/ui/picker/date-picker/date-picker.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

// Features
import { useApartmentsQuery } from '@features/apartments';

// Api
import { useCommonAreasQuery, useCreateReservationMutation } from '../../api/reservations.queries';

const DAY_FORMAT = 'YYYY-MM-DD';

// Mounted only for accounts that may list apartments.
const ApartmentSelect = ({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number) => void;
}) => {
  const [t] = useTranslation('reservations');
  const { data } = useApartmentsQuery({ page: 1, limit: 100, search: '' });

  return (
    <SelectMainComponent
      id="reservation-apartment"
      showSearch={{ optionFilterProp: 'label' }}
      value={value}
      placeholder={t('form.choose')}
      options={(data?.items ?? []).map(({ id, tower, number }) => ({
        value: id,
        label: t('apartment', { tower, number }),
      }))}
      onChange={onChange}
    />
  );
};

export const ReservationFormModal = ({
  choosesApartment,
  onClose,
}: {
  choosesApartment: boolean;
  onClose: () => void;
}) => {
  const [t] = useTranslation('reservations');
  const { data: areas = [] } = useCommonAreasQuery();
  const create = useCreateReservationMutation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [apartmentId, setApartmentId] = useState<number | null>(null);
  const [areaId, setAreaId] = useState<number | null>(null);
  const [date, setDate] = useState(() => dayjs().add(1, 'day').format(DAY_FORMAT));
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const area = areas.find(({ id }) => id === areaId);
  const isComplete = Boolean(area && startTime && endTime && (!choosesApartment || apartmentId));

  const submit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!isComplete) return;
    setErrorMessage(null);
    try {
      await create.mutateAsync({
        commonAreaId: areaId!,
        date,
        startTime,
        endTime,
        ...(apartmentId !== null && { apartmentId }),
      });
      onClose();
    } catch (error) {
      setErrorMessage((error as { message?: string }).message ?? t('form.genericError'));
    }
  };

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t('form.title')}
      footer={null}
      onCancel={() => !create.isPending && onClose()}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        {choosesApartment && (
          <label className="flex flex-col gap-1.5" htmlFor="reservation-apartment">
            <span className="font-semibold">{t('form.apartment')}</span>
            <ApartmentSelect value={apartmentId} onChange={setApartmentId} />
          </label>
        )}
        <label className="flex flex-col gap-1.5" htmlFor="reservation-area">
          <span className="font-semibold">{t('form.area')}</span>
          <SelectMainComponent
            id="reservation-area"
            value={areaId}
            placeholder={t('form.choose')}
            options={areas
              .filter(({ isActive }) => isActive)
              .map(({ id, name }) => ({ value: id, label: name }))}
            onChange={(value: number) => setAreaId(value)}
          />
          {area && (
            <span className="reservations__muted">
              {t('areas.hours', { open: area.openTime, close: area.closeTime })}
              {area.requiresApproval && `. ${t('form.needsApproval')}`}
            </span>
          )}
        </label>
        <label className="flex flex-col gap-1.5" htmlFor="reservation-date">
          <span className="font-semibold">{t('form.date')}</span>
          <DatePickerComponent
            id="reservation-date"
            className="!w-full"
            allowClear={false}
            value={dayjs(date)}
            disabledDate={(day) => day.isBefore(dayjs(), 'day')}
            onChange={(day) => {
              if (day && !Array.isArray(day)) setDate(day.format(DAY_FORMAT));
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['start', startTime, setStartTime],
              ['end', endTime, setEndTime],
            ] as const
          ).map(([name, value, setValue]) => (
            <label className="flex flex-col gap-1.5" htmlFor={`reservation-${name}`} key={name}>
              <span className="font-semibold">{t(`form.${name}`)}</span>
              <InputMainComponent
                id={`reservation-${name}`}
                type="time"
                height="md"
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
            </label>
          ))}
        </div>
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
            loading={create.isPending}
          >
            {t('form.book')}
          </ButtonComponent>
        </div>
      </form>
    </ModalComponent>
  );
};
