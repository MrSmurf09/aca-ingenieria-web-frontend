// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputTextAreaComponent } from '@shared/ui/inputs/input-textarea/input-textarea.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';

// Libraries
import { useState } from 'react';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';

// Api
import { useSaveIncidentMutation } from '../../api/incidents.queries';

// Types
import { INCIDENT_PRIORITIES } from '../../types';
import type { IncidentDto, IncidentPriority } from '../../types';

// Same limits as the API.
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 2000;

interface IncidentFormModalProps {
  // `null` reports a new incident.
  incident: IncidentDto | null;
  onClose: () => void;
}

export const IncidentFormModal = ({ incident, onClose }: IncidentFormModalProps) => {
  const [t] = useTranslation('incidents');
  const save = useSaveIncidentMutation();
  const notify = useNotify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      title: incident?.title ?? '',
      description: incident?.description ?? '',
      priority: (incident?.priority ?? 'medium') as IncidentPriority,
    },
    validationSchema: yup.object({
      title: yup
        .string()
        .trim()
        .min(3, t('form.tooShort'))
        .max(TITLE_MAX, t('form.tooLong'))
        .required(t('form.required')),
      description: yup
        .string()
        .trim()
        .max(DESCRIPTION_MAX, t('form.tooLong'))
        .required(t('form.required')),
    }),
    onSubmit: async (values) => {
      setErrorMessage(null);
      try {
        await save.mutateAsync({ id: incident?.id ?? null, body: values });
        notify.success(t(incident ? 'toast.updated' : 'toast.created'));
        onClose();
      } catch (error) {
        setErrorMessage(errorText(error, t('form.genericError')));
      }
    },
  });
  const { values, errors, touched, setFieldValue, setFieldTouched } = formik;
  const errorOf = (field: 'title' | 'description') =>
    touched[field] && errors[field] ? errors[field] : undefined;

  return (
    <ModalComponent
      centered
      open
      width={520}
      title={t(incident ? 'form.editTitle' : 'form.createTitle')}
      footer={null}
      onCancel={() => !save.isPending && onClose()}
    >
      <form className="flex flex-col gap-2" onSubmit={formik.handleSubmit} noValidate>
        <label className="flex flex-col gap-1.5" htmlFor="incident-title">
          <span className="font-semibold">{t('form.title')}</span>
          <InputMainComponent
            id="incident-title"
            height="md"
            maxLength={TITLE_MAX}
            showCount
            value={values.title}
            status={errorOf('title') ? 'error' : ''}
            onChange={(event) => setFieldValue('title', event.target.value)}
            onBlur={() => setFieldTouched('title', true)}
          />
          <span className="incidents__field-error">{errorOf('title')}</span>
        </label>
        <label className="flex flex-col gap-1.5" htmlFor="incident-description">
          <span className="font-semibold">{t('form.description')}</span>
          <InputTextAreaComponent
            id="incident-description"
            rows={4}
            maxLength={DESCRIPTION_MAX}
            showCount
            value={values.description}
            status={errorOf('description') ? 'error' : ''}
            onChange={(event) => setFieldValue('description', event.target.value)}
            onBlur={() => setFieldTouched('description', true)}
          />
          <span className="incidents__field-error">{errorOf('description')}</span>
        </label>
        <label className="flex flex-col gap-1.5" htmlFor="incident-priority">
          <span className="font-semibold">{t('form.priority')}</span>
          <SelectMainComponent
            id="incident-priority"
            value={values.priority}
            options={INCIDENT_PRIORITIES.map((value) => ({
              value,
              label: t(`priority.${value}`),
            }))}
            onChange={(value: IncidentPriority) => setFieldValue('priority', value)}
          />
        </label>
        {errorMessage && (
          <p className="incidents__field-error" role="alert">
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
