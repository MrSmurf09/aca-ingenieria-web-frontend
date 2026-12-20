import { createContext, useContext } from 'react';

// Infrastructure
import { LocalStorageInfrastructure } from '@shared/lib/infrastructure/local-storage.infrastructure';

export type Theme = 'light' | 'dark';

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export type ThemeUserId = string | number | null | undefined;

const THEMES: readonly Theme[] = ['light', 'dark'];
const ANONYMOUS_USER = 'anonymous';

// One key per account (`theme:7`); before login there is no id, so the login page uses `theme:anonymous`.
export const themeStorageKey = (userId?: ThemeUserId) => `theme:${userId ?? ANONYMOUS_USER}`;

// The last theme applied for a signed-in account, with no id: read before the profile (and so the id) is known, to paint
// the right theme on a reload. Outside the `theme:` namespace so no account id can collide with it. Removed at logout.
export const LAST_THEME_KEY = 'theme-last';

const isTheme = (value: unknown): value is Theme => THEMES.includes(value as Theme);

export const readStoredTheme = (userId?: ThemeUserId): Theme | null => {
  try {
    const stored = LocalStorageInfrastructure.get<unknown>(themeStorageKey(userId), true);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
};

export const systemTheme = (): Theme =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export const readLastTheme = (): Theme | null => {
  try {
    const stored = LocalStorageInfrastructure.get<unknown>(LAST_THEME_KEY, true);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
};

export const rememberLastTheme = (theme: Theme) => {
  try {
    LocalStorageInfrastructure.set(LAST_THEME_KEY, theme);
  } catch {
    // Storage unavailable: the theme is only a first-paint hint.
  }
};

export const forgetLastTheme = () => {
  try {
    LocalStorageInfrastructure.remove(LAST_THEME_KEY);
  } catch {
    // Storage unavailable: nothing to forget.
  }
};

// With an id: the account's stored choice, then the system preference. Without one: the remembered last theme (it exists
// only during a signed-in session), then the anonymous choice, then the system preference.
export const readInitialTheme = (userId?: ThemeUserId): Theme =>
  (userId === undefined || userId === null ? readLastTheme() : null) ??
  readStoredTheme(userId) ??
  systemTheme();

export const storeTheme = (userId: ThemeUserId, theme: Theme) =>
  LocalStorageInfrastructure.set(themeStorageKey(userId), theme);

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset['theme'] = theme;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
};
