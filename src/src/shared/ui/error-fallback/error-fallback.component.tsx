// Components
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './error-fallback.component.scss';

// Types
import type { ErrorFallbackComponentProps } from './error-fallback.component.type';

export const ErrorFallbackComponent = (props: ErrorFallbackComponentProps) => {
  const { resetError } = props;
  const [t] = useTranslation('common');

  const handleReload = () => {
    resetError?.();
    window.location.reload();
  };

  return (
    <div className="error-fallback__container">
      <span className="error-fallback__title">{t('errorBoundary.title')}</span>
      <span className="error-fallback__description">{t('errorBoundary.description')}</span>
      <ButtonComponent type="primary" onClick={handleReload}>
        {t('errorBoundary.reloadButton')}
      </ButtonComponent>
    </div>
  );
};
