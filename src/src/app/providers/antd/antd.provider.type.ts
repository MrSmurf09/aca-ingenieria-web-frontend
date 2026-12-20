import type { ConfigProviderProps } from 'antd';
import type { SupportedLanguage } from '@/shared/translations/languages.const';

export type AntdProviderProps = ConfigProviderProps;

// One list of languages for the whole app (shared/translations/languages.const.ts).
export type SupportedLang = SupportedLanguage;
