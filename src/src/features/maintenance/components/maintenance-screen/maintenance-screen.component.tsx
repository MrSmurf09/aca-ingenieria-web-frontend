// Assets
import { SharedIcons } from '@assets/index';

// Components
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './maintenance-screen.component.scss';

// Types
import type { MaintenanceScreenComponentProps } from './maintenance-screen.component.type';

export const MaintenanceScreenComponent = (props: MaintenanceScreenComponentProps) => {
  const { onRetry, isRetrying = false } = props;
  const [t] = useTranslation('maintenance');

  return (
    <div className="maintenance-screen" role="status">
      <img
        alt={t('imageAlt')}
        src={SharedIcons.icon_maintenance}
        className="maintenance-screen__img"
      />

      <div className="maintenance-screen__content">
        <span className="maintenance-screen__badge">{t('badge')}</span>
        <h1 className="maintenance-screen__title">{t('title')}</h1>
        <p className="maintenance-screen__description">{t('description')}</p>
        <ButtonComponent
          type="primary"
          height="lg"
          loading={isRetrying}
          className="maintenance-screen__button"
          onClick={onRetry}
        >
          {t('retryButton')}
        </ButtonComponent>
      </div>
    </div>
  );
};
