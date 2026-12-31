// Config
import { setDayjsLocale } from '@shared/lib/core/config/dayjs.config';

// Libraries
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useImmer } from 'use-immer';

// Styles
import './change-translations.component.scss';

// Translations
import { i18n, loadLocales } from '@/shared/translations/i18n';

const LANGUAGES = [
  { value: 'es', short: 'ES', nameKey: 'spanish' },
  { value: 'en', short: 'EN', nameKey: 'english' },
] as const;

// Language as a small two-option control (ES | EN) with a sliding highlight, instead of a drop-down: there are only two
// languages, so one click is enough and both stay visible.
export const ChangeTranslationsComponent = () => {
  const INITIAL_STATE = {
    languageSelectedState: '',
  };

  const [state, setState] = useImmer(INITIAL_STATE);

  const { languageSelectedState } = state;

  const [t] = useTranslation('navbar');

  useEffect(() => {
    setState((draft) => {
      draft.languageSelectedState = i18n.language;
    });
  }, [setState]);

  const changeLanguage = async (lng: string) => {
    setDayjsLocale(lng);
    await loadLocales(lng);
    await i18n.changeLanguage(lng);
    setState((draft) => {
      draft.languageSelectedState = lng;
    });
  };

  const selectedIndex = Math.max(
    0,
    LANGUAGES.findIndex((language) => languageSelectedState.startsWith(language.value))
  );

  return (
    <div
      role="radiogroup"
      aria-label={t('language')}
      className={`change-translations change-translations--${selectedIndex}`}
    >
      <span className="change-translations__thumb" aria-hidden="true" />
      {LANGUAGES.map((language, index) => (
        <button
          key={language.value}
          type="button"
          role="radio"
          aria-checked={index === selectedIndex}
          aria-label={t(language.nameKey)}
          title={t(language.nameKey)}
          className="change-translations__option"
          onClick={() => void changeLanguage(language.value)}
        >
          {language.short}
        </button>
      ))}
    </div>
  );
};
