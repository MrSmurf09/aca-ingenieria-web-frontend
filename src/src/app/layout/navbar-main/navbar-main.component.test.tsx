// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { apiServer } from '../../../test/api-handlers';
import { renderPage } from '../../../test/render-page';
import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { NavbarMainComponent } from './navbar-main.component';

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

beforeAll(async () => {
  await i18nReady;
  await i18n.changeLanguage('es');
  await loadLocales('es');
});

const openThemeSwitch = async () => {
  // The theme is stored under the account id, which is known once the profile has loaded.
  await screen.findByText('Ada Lovelace');
  return screen.findByRole('switch', { name: i18n.t('navbar:darkTheme') });
};

describe('NavbarMainComponent theme switch', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  it('toggles data-theme, stores it per user and keeps it after a reload', async () => {
    const first = await renderPage(<NavbarMainComponent items={[]} onClick={() => undefined} />);
    await userEvent.click(await openThemeSwitch());

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(window.localStorage.getItem('theme:1')).toBe(JSON.stringify('dark'));
    expect(window.localStorage.getItem('theme-last')).toBe(JSON.stringify('dark'));

    first.unmount();
    delete document.documentElement.dataset['theme'];
    await renderPage(<NavbarMainComponent items={[]} onClick={() => undefined} />);

    expect(await openThemeSwitch()).toBeChecked();
    await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('dark'));
  });
});
