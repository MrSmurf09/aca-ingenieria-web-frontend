// Libraries
import { useLayoutEffect, useMemo, useState } from 'react';

// Hooks
import {
  ThemeContext,
  applyTheme,
  readInitialTheme,
  readLastTheme,
  readStoredTheme,
  rememberLastTheme,
  storeTheme,
  systemTheme,
  themeStorageKey,
} from '@shared/lib/hooks/theme.hooks';

// Types
import type { Theme } from '@shared/lib/hooks/theme.hooks';
import type { ThemeProviderProps } from './theme.provider.type';

interface Chosen {
  key: string;
  theme: Theme;
}

export const ThemeProvider = (props: ThemeProviderProps) => {
  const { children, userId } = props;
  const key = themeStorageKey(userId);

  // A choice made in this session is tied to the key it was made for, so another account falls back to its own
  // stored value (or the system one) instead of inheriting it.
  const [chosen, setChosen] = useState<Chosen | null>(null);
  // With an id: the account's own value, else the theme remembered from its last session (so the profile loading does
  // not undo what main.tsx painted), else the system one. Without an id, readInitialTheme (remembered, anonymous, system).
  const hasUser = userId !== undefined && userId !== null;
  const initial = hasUser
    ? (readStoredTheme(userId) ?? readLastTheme() ?? systemTheme())
    : readInitialTheme();
  const theme = chosen?.key === key ? chosen.theme : initial;

  // Layout effect: data-theme is set before any child's effect reads the role tokens (AntdProvider does).
  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Only a signed-in account's theme is remembered: the login page's own choice goes to `theme:anonymous` alone.
  useLayoutEffect(() => {
    if (hasUser) rememberLastTheme(theme);
  }, [hasUser, theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next: Theme) => {
        storeTheme(userId, next);
        setChosen({ key, theme: next });
      },
    }),
    [theme, userId, key]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
