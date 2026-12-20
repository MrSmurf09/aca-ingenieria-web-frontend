// Languages the UI ships, one folder per code under locales/ (languages.const.test.ts checks it). Kept 1:1 with
// base-nestjs-ts's SUPPORTED_LOCALES (common/constants/global/locale.constants.ts): every request sends the active
// one as Accept-Language, so backend error messages come back in the language the UI is showing.
export const SUPPORTED_LANGUAGES = ['es', 'en'] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'es';

// "en-US" → "en"; anything the app does not ship (or nothing yet, before i18next initializes) → the default.
export function toSupportedLanguage(language: string | undefined): SupportedLanguage {
  const base = language?.split('-')[0]?.toLowerCase();
  return SUPPORTED_LANGUAGES.find((supported) => supported === base) ?? DEFAULT_LANGUAGE;
}
