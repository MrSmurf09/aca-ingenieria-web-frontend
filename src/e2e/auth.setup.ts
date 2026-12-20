// Libraries
import { test as setup } from '@playwright/test';

// Config
import { ACCOUNTS } from './support/config';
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
