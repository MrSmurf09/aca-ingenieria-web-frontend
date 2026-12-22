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
import { useSaveVisitMutation } from '../../api/visits.queries';

// Types
import type { VisitDto } from '../../types';

interface VisitFormModalProps {
  // `null` announces a new visit.
  visit: VisitDto | null;
  // Accounts that see every apartment choose which one is visited.
  choosesApartment: boolean;
  onClose: () => void;
}

const DAY_FORMAT = 'YYYY-MM-DD';
// Same limits as the API.
const FIELD_MAX = { visitorName: 120, visitorDocument: 30, vehiclePlate: 10 } as const;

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
  const [t] = useTranslation('visits');
  const { data } = useApartmentsQuery({ page: 1, limit: 100, search: '' });

  return (
    <SelectMainComponent
      id="visit-apartment"
      showSearch={{ optionFilterProp: 'label' }}
      status={status}
      value={value}
      placeholder={t('form.apartmentPlaceholder')}
      options={(data?.items ?? []).map(({ id, tower, number }) => ({
        value: id,
        label: t('apartment', { tower, number }),
      }))}
      onChange={onChange}
    />
  );
};

export const VisitFormModal = ({ visit, choosesApartment, onClose }: VisitFormModalProps) => {
  const [t] = useTranslation('visits');
  const save = useSaveVisitMutation();
  const notify = useNotify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const picksApartment = choosesApartment && visit === null;

  const required = () => yup.string().trim().required(t('form.required'));
  const formik = useFormik({
    initialValues: {
      visitorName: visit?.visitorName ?? '',
      visitorDocument: visit?.visitorDocument ?? '',
      vehiclePlate: visit?.vehiclePlate ?? '',
      visitDate: visit?.visitDate ?? dayjs().format(DAY_FORMAT),
      apartmentId: null as number | null,
    },
    validationSchema: yup.object({
      visitorName: required().max(FIELD_MAX.visitorName, t('form.tooLong')),
      visitorDocument: required().max(FIELD_MAX.visitorDocument, t('form.tooLong')),
      vehiclePlate: yup.string().max(FIELD_MAX.vehiclePlate, t('form.tooLong')),
      visitDate: required(),
      apartmentId: picksApartment
        ? yup.number().nullable().required(t('form.required'))
        : yup.number().nullable(),
    }),
    onSubmit: async ({ apartmentId, vehiclePlate, ...values }) => {
      setErrorMessage(null);
      try {
        await save.mutateAsync({
          id: visit?.id ?? null,
          body: {
            ...values,
            ...(vehiclePlate.trim() && { vehiclePlate: vehiclePlate.trim() }),
            ...(apartmentId !== null && { apartmentId }),
          },
        });
        notify.success(t(visit ? 'toast.updated' : 'toast.created'));
        onClose();
      } catch (error) {
        setErrorMessage(errorText(error, t('form.genericError')));
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;
  const errorOf = (field: keyof typeof values) =>
    touched[field] && errors[field] ? errors[field] : undefined;

  return (
    <ModalComponent
      centered
      open
      width={460}
      title={t(visit ? 'form.editTitle' : 'form.createTitle')}
      footer={null}
      onCancel={() => !save.isPending && onClose()}
    >
      <form className="flex flex-col gap-2" onSubmit={formik.handleSubmit} noValidate>
        {picksApartment && (
          <label className="flex flex-col gap-1.5" htmlFor="visit-apartment">
            <span className="font-semibold">{t('form.apartment')}</span>
            <ApartmentSelect
              value={values.apartmentId}
              status={errorOf('apartmentId') ? 'error' : ''}
              onChange={(value) => setFieldValue('apartmentId', value)}
            />
            <span className="visits__field-error">{errorOf('apartmentId')}</span>
          </label>
        )}
        {(['visitorName', 'visitorDocument', 'vehiclePlate'] as const).map((field) => (
          <label className="flex flex-col gap-1.5" htmlFor={`visit-${field}`} key={field}>
            <span className="font-semibold">{t(`form.${field}`)}</span>
            <InputMainComponent
              id={`visit-${field}`}
              height="md"
              maxLength={FIELD_MAX[field]}
              showCount
              value={values[field]}
              status={errorOf(field) ? 'error' : ''}
              onChange={(event) => setFieldValue(field, event.target.value)}
              onBlur={() => setFieldTouched(field, true)}
            />
            <span className="visits__field-error">{errorOf(field)}</span>
          </label>
        ))}
        <label className="flex flex-col gap-1.5" htmlFor="visit-date">
          <span className="font-semibold">{t('form.visitDate')}</span>
          <DatePickerComponent
            id="visit-date"
            className="!w-full"
            allowClear={false}
            value={dayjs(values.visitDate)}
            disabledDate={(date) => date.isBefore(dayjs(), 'day')}
            onChange={(date) => {
              if (date && !Array.isArray(date))
                void setFieldValue('visitDate', date.format(DAY_FORMAT));
            }}
          />
        </label>
        {errorMessage && (
          <p className="visits__field-error" role="alert">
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
