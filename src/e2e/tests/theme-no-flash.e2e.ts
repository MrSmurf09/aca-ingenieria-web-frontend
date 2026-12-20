// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { spanishText } from '../support/texts';

test.use({ storageState: ACCOUNTS.member.storage });

// A reload of a signed-in session must paint the account's theme from the first frame, even though the account id (and
// so `theme:<id>`) is only known once the profile loads. The profile response is held back to prove it.
test('keeps the chosen theme on a reload while the profile is still loading (AC1)', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByRole('switch', { name: spanishText('navbar', 'darkTheme') }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  let releaseProfile: () => void = () => undefined;
  const profileHeld = new Promise<void>((resolve) => {
    releaseProfile = resolve;
  });
  let profileRequested: () => void = () => undefined;
  const profileRequestSeen = new Promise<void>((resolve) => {
    profileRequested = resolve;
  });
  await page.route('**/user/me', async (route) => {
    profileRequested();
    await profileHeld;
    await route.continue();
  });

  await page.reload();
  await profileRequestSeen;
  // The profile request is pending: no account id yet, so only the remembered theme can explain dark against a light system.
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  releaseProfile();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(
    page.getByRole('switch', { name: spanishText('navbar', 'darkTheme') })
  ).toBeChecked();
});
