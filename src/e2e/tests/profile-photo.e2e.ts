// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { TEXTS } from '../support/texts';

test.use({ storageState: ACCOUNTS.admin.storage });

// A valid 2x1 PNG (the browser must be able to decode it): it is cropped to a square in the browser before it is uploaded.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGM4YWPz38bmxH8AEoMEf+ZHg8IAAAAASUVORK5CYII=',
  'base64'
);

// The photo is stored in S3: it runs where a bucket exists (E2E_S3=1, the cloud deployment), not on the local stack.
test.skip(!process.env['E2E_S3'], 'needs a real S3 bucket');

test('adds, shows and removes the profile photo (AC11)', async ({ page }) => {
  await page.goto('/settings');
  await expect(
    page.getByRole('heading', { name: TEXTS.settingsProfile.personalInfoTitle })
  ).toBeVisible();

  const [upload] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes('/user-avatar/me') && r.request().method() === 'PUT'
    ),
    page
      .locator('input[type="file"]')
      .setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG }),
  ]);
  expect(upload.status()).toBe(200);
  await expect(page.locator('.profile-photo .avatar__photo')).toBeVisible();
  await expect(page.locator('.navbar-main .avatar__photo')).toBeVisible();

  await page.getByRole('button', { name: TEXTS.userAvatar.removeButton }).click();
  const [removal] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes('/user-avatar/me') && r.request().method() === 'DELETE'
    ),
    page.getByRole('button', { name: TEXTS.userAvatar.confirmButton, exact: true }).click(),
  ]);
  expect(removal.status()).toBe(200);
  await expect(page.locator('.profile-photo .avatar__photo')).toHaveCount(0);
});
