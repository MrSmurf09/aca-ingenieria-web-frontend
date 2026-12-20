// libraries
import { useTranslation } from 'react-i18next';

// Styles
import './auth-art.component.scss';

const COLUMNS = 6;
const ROWS = 7;
// Positions of the lit windows, counted left to right and top to bottom.
const LIT = new Set([3, 8, 13, 22, 25, 30, 35, 38]);

// Side panel of the sign-in screens: a facade at night. The drawing is decorative; only the sentence is read.
export const AuthArtComponent = () => {
  const [t] = useTranslation('authentication');

  return (
    <div className="auth-art">
      <div className="auth-art__facade" aria-hidden="true">
        {Array.from({ length: COLUMNS * ROWS }, (_, index) => (
          <span
            className={`auth-art__window${LIT.has(index) ? ' auth-art__window--lit' : ''}`}
            key={index}
          />
        ))}
      </div>
      <p className="auth-art__text">{t('login.tagline')}</p>
    </div>
  );
};
