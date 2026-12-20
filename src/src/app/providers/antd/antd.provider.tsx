// Libraries
import { useMemo, useSyncExternalStore } from 'react';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { useTranslation } from 'react-i18next';

// Antd Locales
import esES from 'antd/locale/es_ES';
import enUS from 'antd/locale/en_US';
import type { Locale } from 'antd/es/locale';

// Hooks
import { useTheme } from '@shared/lib/hooks/theme.hooks';

// Styles
import varStyles from '@/shared/styles/variables.module.scss';

// Types
import type { AntdProviderProps, SupportedLang } from './antd.provider.type';

// Role tokens (theme.scss) antd needs as literal values. Its dark algorithm would otherwise pick its own greys and rows
// would not match the surfaces drawn with our tokens (DARK_ONLY_TOKENS); the others hold the 4.5:1 text contrast in
// both themes, because antd's defaults (secondary text, primary buttons) do not.
const BOTH_THEMES_TOKENS = {
  colorTextDescription: '--color-text-muted',
} as const;
const DARK_ONLY_TOKENS = {
  colorBgLayout: '--color-bg',
  colorBgContainer: '--color-surface',
  colorBgElevated: '--color-surface-muted',
  colorFillAlter: '--color-surface-muted',
  colorBorder: '--color-border-strong',
  colorBorderSecondary: '--color-border',
  colorText: '--color-text',
  colorTextSecondary: '--color-text-muted',
} as const;
const BUTTON_TOKENS = {
  colorPrimary: '--color-primary-action',
  colorPrimaryHover: '--color-primary-action-hover',
  colorPrimaryActive: '--color-primary-action-active',
  primaryColor: '--color-on-primary-action',
} as const;

const readTokens = (tokens: Record<string, string>): Record<string, string> => {
  const styles = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    Object.entries(tokens).map(([token, variable]) => [
      token,
      styles.getPropertyValue(variable).trim(),
    ])
  );
};

// data-theme is an external system (ThemeProvider writes it in a layout effect), so the tokens are read from it with
// a subscription instead of copying them into state.
const subscribeToThemeAttribute = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};
const getRoleTokensSnapshot = () =>
  JSON.stringify({
    global: readTokens({
      ...BOTH_THEMES_TOKENS,
      ...(document.documentElement.dataset['theme'] === 'dark' ? DARK_ONLY_TOKENS : {}),
    }),
    button: readTokens(BUTTON_TOKENS),
  });

export const AntdProvider = (props: AntdProviderProps) => {
  const { i18n } = useTranslation();
  const { theme } = useTheme();
  const antdLocales: Record<SupportedLang, Locale> = { es: esES, en: enUS };
  const lang = (i18n.language as SupportedLang) || 'es';

  const roleTokensJson = useSyncExternalStore(subscribeToThemeAttribute, getRoleTokensSnapshot);
  const roleTokens = useMemo(
    () =>
      JSON.parse(roleTokensJson) as {
        global: Record<string, string>;
        button: Record<string, string>;
      },
    [roleTokensJson]
  );

  const defaultProps: AntdProviderProps = {
    theme: {
      algorithm: theme === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: varStyles['colorPrimary']!,
        fontFamily: 'var(--font-body)',
        borderRadius: 10,
        controlHeight: 38,
        controlHeightLG: 52,
        ...roleTokens.global,
      },
      components: {
        // White text on the palette primary is 2.75:1: buttons use the primary-action role tokens in both themes.
        Button: roleTokens.button,
        Progress: {
          defaultColor: varStyles['colorBlueDeFrance']!,
          colorError: varStyles['colorElectricRed']!,
        },
        Table: {
          padding: 8,
          margin: 0,
        },
      },
    },
  };
  return <ConfigProvider {...defaultProps} {...props} locale={antdLocales[lang]} />;
};
