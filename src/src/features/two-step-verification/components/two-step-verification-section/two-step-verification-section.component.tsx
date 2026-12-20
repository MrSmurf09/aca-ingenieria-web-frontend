// Components - shared
import { ButtonComponent } from '@shared/ui/button/button.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

// Api
import { useMfaStatusQuery } from '../../api/two-step-verification.queries';

// Components
import { MfaPasswordCodeModalComponent } from '../mfa-password-code-modal/mfa-password-code-modal.component';
import { MfaSetupModalComponent } from '../mfa-setup-modal/mfa-setup-modal.component';

// Styles
import './two-step-verification-section.component.scss';

// Types
import type {
  TwoStepVerificationModal,
  TwoStepVerificationSectionComponentProps,
} from './two-step-verification-section.component.type';

const TITLE_ID = 'two-step-verification-title';

// The profile's "Two-step verification" card (spec AC6-AC8): the status, and the modals to set it up, replace the
// recovery codes or turn it off. It renders nothing when the backend has the feature off (`/mfa/*` answers 404).
export const TwoStepVerificationSectionComponent = ({
  onNotify,
  onSessionEnded,
}: TwoStepVerificationSectionComponentProps) => {
  const [t] = useTranslation('two-step-verification');
  const { data: status, isLoading, isError, refetch } = useMfaStatusQuery();
  const [openModal, setOpenModal] = useState<TwoStepVerificationModal | null>(null);

  if (isLoading) {
    return (
      <PageCardComponent className="two-step-verification" aria-label={t('section.title')}>
        <SkeletonComponent variant="form" rows={2} />
      </PageCardComponent>
    );
  }

  if (isError) {
    return (
      <PageCardComponent className="two-step-verification" aria-labelledby={TITLE_ID}>
        <h2 id={TITLE_ID} className="two-step-verification__title">
          {t('section.title')}
        </h2>
        <p className="two-step-verification__error">{t('section.loadError')}</p>
        <div className="two-step-verification__actions">
          <ButtonComponent
            className="two-step-verification__action"
            color="primary"
            variant="outlined"
            onClick={() => void refetch()}
          >
            {t('section.retryButton')}
          </ButtonComponent>
        </div>
      </PageCardComponent>
    );
  }

  // `null`: the backend has two-step verification off, so the feature does not show itself.
  if (!status) return null;

  const closeModal = () => setOpenModal(null);

  return (
    <PageCardComponent className="two-step-verification" aria-labelledby={TITLE_ID}>
      <div className="two-step-verification__header">
        <div className="two-step-verification__heading">
          <h2 id={TITLE_ID} className="two-step-verification__title">
            {t('section.title')}
          </h2>
          <p className="two-step-verification__description">{t('section.description')}</p>
        </div>
        <TagComponent variant={status.enabled ? 'success' : 'default'}>
          {t(status.enabled ? 'section.statusEnabled' : 'section.statusDisabled')}
        </TagComponent>
      </div>
      {status.enabled && (
        <p className="two-step-verification__remaining">
          {t('section.recoveryRemaining', { count: status.recoveryCodesRemaining })}
        </p>
      )}
      <div className="two-step-verification__actions">
        {status.enabled ? (
          <>
            <ButtonComponent
              className="two-step-verification__action"
              color="primary"
              variant="outlined"
              onClick={() => setOpenModal('regenerate')}
            >
              {t('section.regenerateButton')}
            </ButtonComponent>
            <ButtonComponent
              className="two-step-verification__action"
              color="danger"
              variant="outlined"
              onClick={() => setOpenModal('disable')}
            >
              {t('section.disableButton')}
            </ButtonComponent>
          </>
        ) : (
          <ButtonComponent
            className="two-step-verification__action"
            type="primary"
            onClick={() => setOpenModal('setup')}
          >
            {t('section.enableButton')}
          </ButtonComponent>
        )}
      </div>
      {openModal === 'setup' && <MfaSetupModalComponent onClose={closeModal} />}
      {(openModal === 'disable' || openModal === 'regenerate') && (
        <MfaPasswordCodeModalComponent
          mode={openModal}
          onClose={closeModal}
          onDisabled={() => {
            closeModal();
            onNotify('success', t('disable.success'));
            onSessionEnded();
          }}
        />
      )}
    </PageCardComponent>
  );
};
