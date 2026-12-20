// Libraries
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Constants
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from './languages.const';

export const i18n = i18next;

const locales = import.meta.glob<{ default: Record<string, string> }>('./locales/**/*.json');

export async function loadLocales(lng: string) {
  const modules = Object.entries(locales).filter(([path]) => path.includes(`/locales/${lng}/`));

  for (const [path, loader] of modules) {
    const match = path.match(/\.\/locales\/.+\/(.+)\.json$/);
    const ns = match?.[1] ?? 'translation';
    const mod = await loader();
    i18n.addResourceBundle(lng, ns, mod.default, true, true);
  }
}

// `i18next.init()` resolves once language detection finishes, but namespace bundles are loaded
// separately by `loadLocales` (async `import.meta.glob`) through the `languageChanged` listener
// below — nothing awaits that call, so the very first render could race it and show raw keys
// instead of translated text. `main.tsx` awaits this promise before mounting React so the initial
// namespace set is always ready for first paint; `languageChanged` keeps handling later, explicit
// language switches.
export const i18nReady: Promise<void> = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: DEFAULT_LANGUAGE,
    // Anything else (a stray cookie from another app on localhost, say) is ignored instead of showing raw keys.
    supportedLngs: [...SUPPORTED_LANGUAGES],
    defaultNS: 'translation',
    detection: {
      order: ['querystring', 'cookie', 'localStorage', 'navigator'],
      caches: ['cookie'],
      // Own name: cookies are shared by every app on the same host, whatever the port.
      lookupCookie: 'vecindo_lang',
      convertDetectedLanguage: (lng) => {
        return lng.split('-')[0] ?? lng;
      },
    },
    interpolation: { escapeValue: false },
  })
  .then(() => loadLocales(i18n.language))
  .catch(() => undefined);

i18n.on('languageChanged', loadLocales);
