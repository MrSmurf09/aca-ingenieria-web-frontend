// Components - shared
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useTranslation } from 'react-i18next';

// Styles
import './social-login-buttons.component.scss';

// Types
import type { SocialLoginButtonsComponentProps } from './social-login-buttons.component.type';

// The extension point for "continue with ..." sign-in (spec AC9). It is only the place where the buttons would sit:
// no provider, route or OAuth dependency ships with the base. With an empty list nothing is drawn, not even the divider.
export const SocialLoginButtonsComponent = ({
  providers = [],
}: SocialLoginButtonsComponentProps) => {
  const [t] = useTranslation('authentication');

  if (providers.length === 0) return null;

  return (
    <div className="social-login-buttons">
      <div
        className="social-login-buttons__divider"
        role="separator"
        aria-label={t('login.social.divider')}
      >
        <span className="social-login-buttons__divider-text" aria-hidden="true">
          {t('login.social.divider')}
        </span>
      </div>
      <ul className="social-login-buttons__list">
        {providers.map((provider) => (
          <li key={provider.key} className="social-login-buttons__item">
            <ButtonComponent
              height="lg"
              icon={provider.icon}
              className="social-login-buttons__button"
              onClick={provider.onSelect}
            >
              {t(provider.labelKey)}
            </ButtonComponent>
          </li>
        ))}
      </ul>
    </div>
  );
};
