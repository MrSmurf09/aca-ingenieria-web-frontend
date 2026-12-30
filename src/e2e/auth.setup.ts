// Libraries
import { test as setup } from '@playwright/test';

// Config
import { ACCOUNTS } from './support/config';
import { saveApiTokens } from './support/api';
import { loginThroughForm } from './support/login';

// One login per role per run; every other test reuses the saved session (login is limited to 5 per minute per account).
setup('sign in as admin', async ({ page }) => {
  await loginThroughForm(page, ACCOUNTS.admin.email);
  await page.context().storageState({ path: ACCOUNTS.admin.storage });
});

setup('sign in as member', async ({ page }) => {
  await loginThroughForm(page, ACCOUNTS.member.email);
  await page.context().storageState({ path: ACCOUNTS.member.storage });
});

setup('sign in as porter', async ({ page }) => {
  await loginThroughForm(page, ACCOUNTS.porter.email);
  await page.context().storageState({ path: ACCOUNTS.porter.storage });
});

setup('sign in as resident', async ({ page }) => {
  await loginThroughForm(page, ACCOUNTS.resident.email, undefined, /\/visits/);
  await page.context().storageState({ path: ACCOUNTS.resident.storage });
});

// The tests prepare and clean their data through the API with these tokens.
setup('get the API tokens', async () => {
  await saveApiTokens();
});
