// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LAST_THEME_KEY,
  applyTheme,
  forgetLastTheme,
  readInitialTheme,
  rememberLastTheme,
  themeStorageKey,
} from './theme.hooks';

const setSystemDark = (isDark: boolean) => {
  window.matchMedia = ((query: string) =>
    ({ matches: isDark, media: query }) as MediaQueryList) as typeof window.matchMedia;
};

describe('theme helpers', () => {
  beforeEach(() => window.localStorage.clear());

  it('reads the anonymous preference, then the system one', () => {
    setSystemDark(true);
    expect(readInitialTheme()).toBe('dark');

    window.localStorage.setItem(themeStorageKey(), JSON.stringify('light'));
    expect(readInitialTheme()).toBe('light');
  });

  it('ignores a stored value that is not a theme', () => {
    setSystemDark(false);
    window.localStorage.setItem(themeStorageKey(3), JSON.stringify('purple'));
    expect(readInitialTheme(3)).toBe('light');
  });

  it('writes the theme on the root element', () => {
    applyTheme('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  describe('remembered last theme', () => {
    it('uses its own key outside the theme: namespace', () => {
      expect(LAST_THEME_KEY).toBe('theme-last');
    });

    it('beats theme:anonymous and the system preference when there is no id', () => {
      setSystemDark(false);
      window.localStorage.setItem(themeStorageKey(), JSON.stringify('light'));
      rememberLastTheme('dark');

      expect(window.localStorage.getItem(LAST_THEME_KEY)).toBe(JSON.stringify('dark'));
      expect(readInitialTheme()).toBe('dark');
    });

    it('is ignored when an id is given', () => {
      setSystemDark(false);
      rememberLastTheme('dark');

      expect(readInitialTheme(7)).toBe('light');
      window.localStorage.setItem(themeStorageKey(7), JSON.stringify('light'));
      setSystemDark(true);
      expect(readInitialTheme(7)).toBe('light');
    });

    it('ignores a value that is not a theme', () => {
      setSystemDark(true);
      window.localStorage.setItem(LAST_THEME_KEY, JSON.stringify('purple'));
      expect(readInitialTheme()).toBe('dark');

      window.localStorage.setItem(LAST_THEME_KEY, 'not json');
      expect(readInitialTheme()).toBe('dark');
    });

    it('goes back to theme:anonymous then the system after forgetLastTheme', () => {
      setSystemDark(true);
      rememberLastTheme('light');
      expect(readInitialTheme()).toBe('light');

      forgetLastTheme();

      expect(window.localStorage.getItem(LAST_THEME_KEY)).toBeNull();
      expect(readInitialTheme()).toBe('dark');
    });

    it('tolerates a storage that throws', () => {
      setSystemDark(true);
      const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('denied');
      });
      const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('denied');
      });

      expect(() => rememberLastTheme('dark')).not.toThrow();
      expect(() => forgetLastTheme()).not.toThrow();
      expect(readInitialTheme()).toBe('dark');

      set.mockRestore();
      remove.mockRestore();
      get.mockRestore();
    });
  });
});
