// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './password-requirements.component.scss';

// Types
import type { PasswordRequirementsComponentProps } from './password-requirements.component.type';

// The rules a password must meet: each one starts with a circle that fills green with a check once it is met.
export const PasswordRequirementsComponent = ({
  title,
  items,
  className = '',
}: PasswordRequirementsComponentProps) => {
  const [t] = useTranslation('common');

  return (
    <div className={`password-requirements ${className}`.trim()}>
      {title && <span className="password-requirements__title">{title}</span>}
      <ul className="password-requirements__list">
        {items.map(({ key, label, met }) => (
          <li
            key={key}
            className={`password-requirements__item${met ? ' password-requirements__item--met' : ''}`}
          >
            <span className="password-requirements__circle" aria-hidden="true">
              <svg className="password-requirements__check" viewBox="0 0 12 12" focusable="false">
                <path d="M2.4 6.3l2.4 2.4 4.8-5.2" />
              </svg>
            </span>
            {label}
            <span className="password-requirements__state">
              {met ? t('passwordRequirements.met') : t('passwordRequirements.pending')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
