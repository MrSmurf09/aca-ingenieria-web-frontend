// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './config-error.component.scss';

// Types
import type { ConfigErrorComponentProps } from './config-error.component.type';

// Shown instead of the whole app when the build is missing required configuration (see shared/lib/core/env.ts).
export const ConfigErrorComponent = ({ problems }: ConfigErrorComponentProps) => {
  const [t] = useTranslation('common');

  return (
    <div className="config-error__container" role="alert">
      <h1 className="config-error__title">{t('configError.title')}</h1>
      <p className="config-error__description">{t('configError.description')}</p>
      <ul className="config-error__list">
        {problems.map((problem) => (
          <li key={problem} className="config-error__item">
            {problem}
          </li>
        ))}
      </ul>
    </div>
  );
};
