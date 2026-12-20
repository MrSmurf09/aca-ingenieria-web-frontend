// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { loginThroughForm } from '../support/login';
import { TEXTS } from '../support/texts';

// Constants (the key the app stores the session under)
import { LocalStorageConst } from '../../src/shared/lib/core/constants/infrastructure/local-storage.const';

const readToken = (page: import('@playwright/test').Page) =>
  page.evaluate((key) => window.localStorage.getItem(key), LocalStorageConst.TOKEN_SESSION);

// A fresh session through the form: the shared admin/member sessions come from auth.setup.ts.
test('logs in, lands on home, logs out and the session is gone (AC2)', async ({ page }) => {
  await loginThroughForm(page, ACCOUNTS.loginFlow.email);
  expect(await readToken(page)).not.toBeNull();

  await page.getByRole('button', { name: TEXTS.navbar.userMenu }).click();
  await page.getByRole('menuitem', { name: TEXTS.navbar.logout }).click();

  await expect(page).toHaveURL(/\/login/);
  expect(await readToken(page)).toBeNull();
});

test('a signed-out visitor is sent to the login from a protected page', async ({ page }) => {
  await page.goto('/admin/users');

  await expect(page).toHaveURL(/\/login/);
});
