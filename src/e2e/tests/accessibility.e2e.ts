// Libraries
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Config
import { ACCOUNTS, PASSWORD } from '../support/config';
import { TEXTS, spanishText } from '../support/texts';

type Scheme = 'light' | 'dark';

const SCHEMES: readonly Scheme[] = ['light', 'dark'];
const SIGNED_OUT = { cookies: [], origins: [] };

interface Screen {
  name: string;
  path: string;
  storageState: string | typeof SIGNED_OUT;
  // What proves the page finished rendering before axe looks at it.
  ready: (page: Page) => Promise<void>;
  // Brings up what axe must also see (a modal), then proves it is on screen.
  open?: (page: Page) => Promise<void>;
}

const SCREENS: readonly Screen[] = [
  {
    name: 'login',
    path: '/login',
    storageState: SIGNED_OUT,
    ready: (page) =>
      expect(page.getByRole('button', { name: TEXTS.login.submitButton })).toBeVisible(),
  },
  {
    name: 'users list',
    path: '/admin/users',
    storageState: ACCOUNTS.admin.storage,
    ready: async (page) => {
      await expect(page.getByRole('heading', { name: TEXTS.usersList.title })).toBeVisible();
      await expect(page.getByRole('row').nth(1)).toBeVisible();
    },
  },
  {
    name: 'profile',
    path: '/settings',
    storageState: ACCOUNTS.member.storage,
    ready: (page) =>
      expect(
        page.getByRole('heading', { name: spanishText('settings-profile', 'personalInfoTitle') })
      ).toBeVisible(),
  },
  // The two-step verification card and its setup modal: first the password step, then the QR and text key. Needs the
  // backend with MFA_ENABLED=true; the member account is not enrolled, and the setup it starts is never confirmed.
  {
    name: 'profile with the two-step setup modal on the password step',
    path: '/settings',
    storageState: ACCOUNTS.member.storage,
    ready: (page) =>
      expect(page.getByRole('heading', { name: TEXTS.twoStep.sectionTitle })).toBeVisible(),
    open: async (page) => {
      await page.getByRole('button', { name: TEXTS.twoStep.enableButton }).click();
      await expect(
        page.getByRole('dialog').getByLabel(TEXTS.twoStep.setupPasswordLabel)
      ).toBeVisible();
      // Contrast is computed from the painted colors, so the modal's fade-in must be over.
      await expect(page.getByRole('dialog')).toHaveCSS('opacity', '1');
    },
  },
  {
    name: 'profile with the two-step setup modal',
    path: '/settings',
    storageState: ACCOUNTS.member.storage,
    ready: (page) =>
      expect(page.getByRole('heading', { name: TEXTS.twoStep.sectionTitle })).toBeVisible(),
    open: async (page) => {
      await page.getByRole('button', { name: TEXTS.twoStep.enableButton }).click();
      await page.getByRole('dialog').getByLabel(TEXTS.twoStep.setupPasswordLabel).fill(PASSWORD);
      await page.getByRole('button', { name: TEXTS.twoStep.setupPasswordSubmit }).click();
      await expect(page.getByRole('img', { name: TEXTS.twoStep.qrLabel })).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCSS('opacity', '1');
    },
  },
];

// Contrast needs real layout and computed colors, which jsdom does not have: it is checked here, in a browser, once
// per theme. With no stored choice the app follows prefers-color-scheme (AC9), so emulating the scheme selects the
// theme; any stored `theme:*` key and the remembered `theme-last` are cleared first so a previous run cannot decide it.
for (const screen of SCREENS) {
  test.describe(`${screen.name} contrast`, () => {
    test.use({ storageState: screen.storageState });

    for (const scheme of SCHEMES) {
      test(`has no contrast or WCAG A/AA violations in the ${scheme} theme (AC10)`, async ({
        page,
      }) => {
        await page.addInitScript(() => {
          for (const key of Object.keys(window.localStorage))
            if (key.startsWith('theme:') || key === 'theme-last')
              window.localStorage.removeItem(key);
        });
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(screen.path);
        await screen.ready(page);
        await screen.open?.(page);
        await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);

        const results = await new AxeBuilder({ page })
          .withRules(['color-contrast'])
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();

        expect(
          results.violations.map((violation) => ({
            rule: violation.id,
            targets: violation.nodes.map(
              (node) => `${node.target.join(' ')} :: ${node.any[0]?.message ?? ''}`
            ),
          }))
        ).toEqual([]);
      });
    }
  });
}
