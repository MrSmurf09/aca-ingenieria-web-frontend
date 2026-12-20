// Components - shared
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';

// Config
import { setDayjsLocale } from '@shared/lib/core/config/dayjs.config';

// Libraries
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useImmer } from 'use-immer';

// Translations
import { i18n, loadLocales } from '@/shared/translations/i18n';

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

  return (
    <SelectMainComponent
      height="md"
      aria-label={t('language')}
      value={languageSelectedState}
      onChange={(value: string) => changeLanguage(value)}
      options={[
        { value: 'en', label: t('english') },
        { value: 'es', label: t('spanish') },
      ]}
    />
  );
};
