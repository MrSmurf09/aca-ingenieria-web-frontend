// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputNumberComponent } from '@shared/ui/inputs/input-number/input-number.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';

// Api
import { useSaveApartmentMutation } from '../../api/apartments.queries';

// Types
import type { ApartmentDto } from '../../types';

interface ApartmentFormModalProps {
  // `null` creates a new apartment.
  apartment: ApartmentDto | null;
  onClose: () => void;
}

// Same limits as the API.
const FIELD_MAX = { tower: 20, number: 10 } as const;

export const ApartmentFormModal = ({ apartment, onClose }: ApartmentFormModalProps) => {
  const [t] = useTranslation('apartments');
  const save = useSaveApartmentMutation();
  const notify = useNotify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      tower: apartment?.tower ?? '',
      number: apartment?.number ?? '',
      floor: apartment?.floor ?? (null as number | null),
    },
    validationSchema: yup.object({
      tower: yup
        .string()
        .trim()
        .required(t('form.required'))
        .max(FIELD_MAX.tower, t('form.tooLong')),
      number: yup
        .string()
        .trim()
        .required(t('form.required'))
        .max(FIELD_MAX.number, t('form.tooLong')),
      floor: yup
        .number()
        .typeError(t('form.required'))
        .required(t('form.required'))
        .integer(t('form.floorRange'))
        .min(0, t('form.floorRange'))
        .max(200, t('form.floorRange')),
    }),
    onSubmit: async ({ tower, number, floor }) => {
      setErrorMessage(null);
      try {
        await save.mutateAsync({
          id: apartment?.id ?? null,
          body: {
            tower: tower.trim(),
            number: number.trim(),
            floor: floor!,
            isActive: apartment?.isActive ?? true,
          },
        });
        notify.success(t(apartment ? 'toast.updated' : 'toast.created'));
        onClose();
      } catch (error) {
        setErrorMessage(errorText(error, t('form.genericError')));
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;
  const errorOf = (field: 'tower' | 'number' | 'floor') =>
    touched[field] && errors[field] ? errors[field] : undefined;

  return (
    <ModalComponent
      centered
      open
      width={440}
      title={t(apartment ? 'form.editTitle' : 'form.createTitle')}
      footer={null}
      onCancel={() => !save.isPending && onClose()}
    >
      <form className="flex flex-col gap-2" onSubmit={formik.handleSubmit} noValidate>
        {(['tower', 'number'] as const).map((field) => (
          <label className="flex flex-col gap-1.5" htmlFor={`apartment-${field}`} key={field}>
            <span className="font-semibold">{t(`form.${field}`)}</span>
            <InputMainComponent
              id={`apartment-${field}`}
              height="md"
              maxLength={FIELD_MAX[field]}
              showCount
              value={values[field]}
              status={errorOf(field) ? 'error' : ''}
              onChange={(event) => setFieldValue(field, event.target.value)}
              onBlur={() => setFieldTouched(field, true)}
            />
            <span className="apartments__field-error">{errorOf(field)}</span>
          </label>
        ))}
        <label className="flex flex-col gap-1.5" htmlFor="apartment-floor">
          <span className="font-semibold">{t('form.floor')}</span>
          <InputNumberComponent
            id="apartment-floor"
            className="!w-full"
            min={0}
            max={200}
            value={values.floor}
            status={errorOf('floor') ? 'error' : ''}
            onChange={(value) => setFieldValue('floor', value)}
            onBlur={() => setFieldTouched('floor', true)}
          />
          <span className="apartments__field-error">{errorOf('floor')}</span>
        </label>
        {errorMessage && (
          <p className="apartments__field-error" role="alert">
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
