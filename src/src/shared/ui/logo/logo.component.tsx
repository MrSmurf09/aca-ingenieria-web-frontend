// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './logo.component.scss';

interface LogoComponentProps {
  className?: string;
  // Only the mark, without the name (the narrow side bar).
  iconOnly?: boolean;
}

// The mark of Vecindo and its name. Drawn here (not an image) so the name takes the text color of each theme.
export const LogoComponent = ({ className, iconOnly = false }: LogoComponentProps) => {
  const [t] = useTranslation('common');

  return (
    <span className={`logo${className ? ` ${className}` : ''}`}>
      <svg className="logo__mark" viewBox="0 0 120 120" role="img" aria-label={t('appName')}>
        <defs>
          <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop className="logo__stop logo__stop--from" offset="0" />
            <stop className="logo__stop logo__stop--to" offset="1" />
          </linearGradient>
        </defs>
        <rect width="120" height="120" rx="28" fill="url(#logo-gradient)" />
        <path
          d="M32 40l28 44 28-44"
          fill="none"
          stroke="currentColor"
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="logo__v"
        />
        <rect x="52" y="24" width="16" height="16" rx="4" className="logo__window" />
      </svg>
      {!iconOnly && <span className="logo__name">{t('appName')}</span>}
    </span>
  );
};
