// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiTrash2 } from 'react-icons/fi';

// Api
import {
  useAssignResidentMutation,
  useAvailableResidentsQuery,
  useUnassignResidentMutation,
} from '../../api/apartments.queries';

// Types
import type { ApartmentDto, ResidentRelation } from '../../types';

interface ResidentsModalProps {
  apartment: ApartmentDto;
  onClose: () => void;
}

export const ResidentsModal = ({ apartment, onClose }: ResidentsModalProps) => {
  const [t] = useTranslation('apartments');
  const { data: available = [] } = useAvailableResidentsQuery();
  const assign = useAssignResidentMutation();
  const unassign = useUnassignResidentMutation();
  const [userId, setUserId] = useState<number | null>(null);
  const [relation, setRelation] = useState<ResidentRelation>('owner');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setErrorMessage(null);
    try {
      await action();
    } catch (error) {
      setErrorMessage((error as { message?: string }).message ?? t('form.genericError'));
    }
  };

  return (
    <ModalComponent
      centered
      open
      width={480}
      title={t('residents.title', { tower: apartment.tower, number: apartment.number })}
      footer={null}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4">
        {apartment.residents.length === 0 ? (
          <p>{t('residents.empty')}</p>
        ) : (
          <ul className="flex list-none flex-col gap-2">
            {apartment.residents.map((resident) => (
              <li className="apartments__resident" key={resident.userId}>
                <div className="min-w-0">
                  <p className="font-semibold">{resident.name}</p>
                  <p className="apartments__muted">
                    {t(`residents.${resident.relation}`)}, {resident.email}
                  </p>
                </div>
                <ButtonComponent
                  color="danger"
                  variant="outlined"
                  icon={<FiTrash2 />}
                  aria-label={t('residents.remove', { name: resident.name })}
                  onClick={() =>
                    void run(() =>
                      unassign.mutateAsync({ id: apartment.id, userId: resident.userId })
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <SelectMainComponent
            className="flex-1"
            aria-label={t('residents.user')}
            placeholder={t('residents.user')}
            value={userId}
            options={available.map((user) => ({ label: user.name, value: user.id }))}
            onChange={(value: number) => setUserId(value)}
          />
          <SelectMainComponent
            aria-label={t('residents.relation')}
            value={relation}
            options={(['owner', 'tenant'] as const).map((value) => ({
              label: t(`residents.${value}`),
              value,
            }))}
            onChange={(value: ResidentRelation) => setRelation(value)}
          />
          <ButtonComponent
            type="primary"
            disabled={userId === null}
            loading={assign.isPending}
            onClick={() =>
              void run(async () => {
                await assign.mutateAsync({ id: apartment.id, userId: userId!, relation });
                setUserId(null);
              })
            }
          >
            {t('residents.add')}
          </ButtonComponent>
        </div>
        {errorMessage && (
          <p className="apartments__field-error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    </ModalComponent>
  );
};
