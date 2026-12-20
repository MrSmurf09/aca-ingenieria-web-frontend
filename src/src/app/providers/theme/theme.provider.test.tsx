// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

// Hooks
import { LAST_THEME_KEY, themeStorageKey, useTheme } from '@shared/lib/hooks/theme.hooks';

// Providers
import { ThemeProvider } from './theme.provider';

const setSystemDark = (isDark: boolean) => {
  window.matchMedia = ((query: string) =>
    ({
      matches: isDark && query.includes('dark'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
};

const Probe = () => {
  const { theme, setTheme } = useTheme();
  return (
    <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      {theme}
    </button>
  );
};

const mount = (userId?: number, children: ReactNode = <Probe />) =>
  render(<ThemeProvider userId={userId}>{children}</ThemeProvider>);

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset['theme'];
    setSystemDark(false);
  });
  afterEach(() => window.localStorage.clear());

  it('follows the system preference on the first visit', () => {
    setSystemDark(true);
    mount(7);

    expect(screen.getByRole('button')).toHaveTextContent('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('prefers the stored value over the system preference', () => {
    setSystemDark(true);
    window.localStorage.setItem(themeStorageKey(7), JSON.stringify('light'));
    mount(7);

    expect(screen.getByRole('button')).toHaveTextContent('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('keeps one preference per user and one before login', () => {
    expect(themeStorageKey(7)).toBe('theme:7');
    expect(themeStorageKey(8)).not.toBe(themeStorageKey(7));
    expect(themeStorageKey(undefined)).toBe('theme:anonymous');
  });

  it('switches to the stored theme of another user when the account changes', async () => {
    window.localStorage.setItem(themeStorageKey(1), JSON.stringify('dark'));
    window.localStorage.setItem(themeStorageKey(2), JSON.stringify('light'));
    const view = mount(1);
    expect(document.documentElement.dataset['theme']).toBe('dark');

    view.rerender(<ThemeProvider userId={2}>{<Probe />}</ThemeProvider>);

    await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('light'));
  });

  it('toggles data-theme, stores it for the user and survives a reload', () => {
    const first = mount(7);
    expect(document.documentElement.dataset['theme']).toBe('light');

    act(() => screen.getByRole('button').click());
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(window.localStorage.getItem('theme:7')).toBe(JSON.stringify('dark'));

    first.unmount();
    delete document.documentElement.dataset['theme'];
    mount(7);

    expect(screen.getByRole('button')).toHaveTextContent('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  describe('remembered last theme (no flash on reload)', () => {
    const lastTheme = () => window.localStorage.getItem(LAST_THEME_KEY);

    it('paints the remembered theme on the first render without an id, against the system', () => {
      setSystemDark(false);
      window.localStorage.setItem(LAST_THEME_KEY, JSON.stringify('dark'));
      mount();

      expect(screen.getByRole('button')).toHaveTextContent('dark');
      expect(document.documentElement.dataset['theme']).toBe('dark');
      expect(lastTheme()).toBe(JSON.stringify('dark'));
    });

    it('lets the account own stored theme win when the id arrives', async () => {
      setSystemDark(false);
      window.localStorage.setItem(LAST_THEME_KEY, JSON.stringify('dark'));
      window.localStorage.setItem(themeStorageKey(7), JSON.stringify('light'));
      const view = mount();
      expect(document.documentElement.dataset['theme']).toBe('dark');

      view.rerender(<ThemeProvider userId={7}>{<Probe />}</ThemeProvider>);

      await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('light'));
      expect(lastTheme()).toBe(JSON.stringify('light'));
    });

    it('keeps the remembered theme when the account has no stored one', () => {
      setSystemDark(false);
      window.localStorage.setItem(LAST_THEME_KEY, JSON.stringify('dark'));
      const view = mount();

      view.rerender(<ThemeProvider userId={7}>{<Probe />}</ThemeProvider>);

      expect(screen.getByRole('button')).toHaveTextContent('dark');
      expect(document.documentElement.dataset['theme']).toBe('dark');
      expect(lastTheme()).toBe(JSON.stringify('dark'));
    });

    it('writes the remembered theme when an account is applied', () => {
      setSystemDark(true);
      mount(7);

      expect(lastTheme()).toBe(JSON.stringify('dark'));
    });

    it('setTheme with an id writes the account key and the remembered one', () => {
      mount(7);
      act(() => screen.getByRole('button').click());

      expect(window.localStorage.getItem('theme:7')).toBe(JSON.stringify('dark'));
      expect(lastTheme()).toBe(JSON.stringify('dark'));
    });

    it('setTheme without an id writes only the anonymous key', () => {
      mount();
      expect(lastTheme()).toBeNull();

      act(() => screen.getByRole('button').click());

      expect(window.localStorage.getItem('theme:anonymous')).toBe(JSON.stringify('dark'));
      expect(lastTheme()).toBeNull();
    });
  });
});
