// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { DatePickerComponent } from '@shared/ui/picker/date-picker/date-picker.component';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import * as yup from 'yup';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';

// Features
import { useApartmentsQuery } from '@features/apartments';

// Api
import { useCommonAreasQuery, useCreateReservationMutation } from '../../api/reservations.queries';

const DAY_FORMAT = 'YYYY-MM-DD';

// Mounted only for accounts that may list apartments.
const ApartmentSelect = ({
  value,
  status,
  onChange,
}: {
  value: number | null;
  status: 'error' | '';
  onChange: (value: number) => void;
}) => {
  const [t] = useTranslation('reservations');
  const { data } = useApartmentsQuery({ page: 1, limit: 100, search: '' });

  return (
    <SelectMainComponent
      id="reservation-apartment"
      status={status}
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
  const notify = useNotify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      apartmentId: null as number | null,
      areaId: null as number | null,
      date: dayjs().add(1, 'day').format(DAY_FORMAT),
      startTime: '',
      endTime: '',
    },
    validationSchema: yup.object({
      apartmentId: choosesApartment
        ? yup.number().nullable().required(t('form.required'))
        : yup.number().nullable(),
      areaId: yup.number().nullable().required(t('form.required')),
      date: yup.string().required(t('form.required')),
      startTime: yup
        .string()
        .required(t('form.required'))
        .test('opens', function opens(value) {
          const area = areas.find(({ id }) => id === this.parent.areaId);
          if (!area || !value || value >= area.openTime) return true;
          return this.createError({
            message: t('form.outsideHours', { open: area.openTime, close: area.closeTime }),
          });
        }),
      endTime: yup
        .string()
        .required(t('form.required'))
        .test('after', t('form.endAfterStart'), function after(value) {
          const start = this.parent.startTime as string;
          return !value || !start || value > start;
        })
        .test('closes', function closes(value) {
          const area = areas.find(({ id }) => id === this.parent.areaId);
          if (!area || !value || value <= area.closeTime) return true;
          return this.createError({
            message: t('form.outsideHours', { open: area.openTime, close: area.closeTime }),
          });
        }),
    }),
    onSubmit: async ({ apartmentId, areaId, date, startTime, endTime }) => {
      setErrorMessage(null);
      try {
        await create.mutateAsync({
          commonAreaId: areaId!,
          date,
          startTime,
          endTime,
          ...(apartmentId !== null && { apartmentId }),
        });
        notify.success(t('toast.created'));
        onClose();
      } catch (error) {
        setErrorMessage(errorText(error, t('form.genericError')));
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;
  const errorOf = (field: keyof typeof values) =>
    touched[field] && errors[field] ? errors[field] : undefined;
  const area = areas.find(({ id }) => id === values.areaId);

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t('form.title')}
      footer={null}
      onCancel={() => !create.isPending && onClose()}
    >
      <form className="flex flex-col gap-2" onSubmit={formik.handleSubmit} noValidate>
        {choosesApartment && (
          <label className="flex flex-col gap-1.5" htmlFor="reservation-apartment">
            <span className="font-semibold">{t('form.apartment')}</span>
            <ApartmentSelect
              value={values.apartmentId}
              status={errorOf('apartmentId') ? 'error' : ''}
              onChange={(value) => setFieldValue('apartmentId', value)}
            />
            <span className="reservations__field-error">{errorOf('apartmentId')}</span>
          </label>
        )}
        <label className="flex flex-col gap-1.5" htmlFor="reservation-area">
          <span className="font-semibold">{t('form.area')}</span>
          <SelectMainComponent
            id="reservation-area"
            value={values.areaId}
            status={errorOf('areaId') ? 'error' : ''}
            placeholder={t('form.choose')}
            options={areas
              .filter(({ isActive }) => isActive)
              .map(({ id, name }) => ({ value: id, label: name }))}
            onChange={(value: number) => setFieldValue('areaId', value)}
          />
          {area && (
            <span className="reservations__muted">
              {t('areas.hours', { open: area.openTime, close: area.closeTime })}
              {area.requiresApproval && `. ${t('form.needsApproval')}`}
            </span>
          )}
          <span className="reservations__field-error">{errorOf('areaId')}</span>
        </label>
        <label className="flex flex-col gap-1.5" htmlFor="reservation-date">
          <span className="font-semibold">{t('form.date')}</span>
          <DatePickerComponent
            id="reservation-date"
            className="!w-full"
            allowClear={false}
            value={dayjs(values.date)}
            disabledDate={(day) => day.isBefore(dayjs(), 'day')}
            onChange={(day) => {
              if (day && !Array.isArray(day)) void setFieldValue('date', day.format(DAY_FORMAT));
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(['start', 'end'] as const).map((name) => {
            const field = name === 'start' ? 'startTime' : 'endTime';
            return (
              <label className="flex flex-col gap-1.5" htmlFor={`reservation-${name}`} key={name}>
                <span className="font-semibold">{t(`form.${name}`)}</span>
                <InputMainComponent
                  id={`reservation-${name}`}
                  type="time"
                  height="md"
                  value={values[field]}
                  status={errorOf(field) ? 'error' : ''}
                  onChange={(event) => setFieldValue(field, event.target.value)}
                  onBlur={() => setFieldTouched(field, true)}
                />
                <span className="reservations__field-error">{errorOf(field)}</span>
              </label>
            );
          })}
        </div>
        {errorMessage && (
          <p className="reservations__field-error" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="mt-3 flex justify-end gap-3">
          <ButtonComponent color="primary" variant="outlined" onClick={onClose}>
            {t('form.cancel')}
          </ButtonComponent>
          <ButtonComponent type="primary" htmlType="submit" loading={create.isPending}>
            {t('form.book')}
          </ButtonComponent>
        </div>
      </form>
    </ModalComponent>
  );
};
