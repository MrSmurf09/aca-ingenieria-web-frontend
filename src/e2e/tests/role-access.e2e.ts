// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { TEXTS, t } from '../support/texts';

const APARTMENTS = t('apartments', 'title');
const LOGS = t('logs', 'title');

test.describe('porter', () => {
  test.use({ storageState: ACCOUNTS.porter.storage });

  test('sees the apartments but no administration entries, and is denied the admin URLs (RNF03)', async ({
    page,
  }) => {
    await page.goto('/home');
    const menu = page.getByRole('menu').first();
    await expect(menu).toContainText(APARTMENTS);
    await expect(menu).not.toContainText(TEXTS.menu.users);
    await expect(menu).not.toContainText(TEXTS.menu.permissions);
    await expect(menu).not.toContainText(LOGS);

    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/denied/);
    await page.goto('/admin/logs');
    await expect(page).toHaveURL(/\/denied/);
  });
});

test.describe('resident', () => {
  test.use({ storageState: ACCOUNTS.resident.storage });

  test('has no panel or apartments in the menu and is denied the apartments URL (RNF03)', async ({
    page,
  }) => {
    await page.goto('/visits');
    const menu = page.getByRole('menu').first();
    await expect(menu).not.toContainText(TEXTS.menu.home);
    await expect(menu).not.toContainText(APARTMENTS);
    await expect(menu).not.toContainText(TEXTS.menu.users);

    await page.goto('/apartments');
    await expect(page).toHaveURL(/\/denied/);
    await page.goto('/admin/catalog');
    await expect(page).toHaveURL(/\/denied/);
    await page.goto('/admin/logs');
    await expect(page).toHaveURL(/\/denied/);
  });
});

test.describe('admin', () => {
  test.use({ storageState: ACCOUNTS.admin.storage });

  test('sees every module of the complex in the menu (RNF03)', async ({ page }) => {
    await page.goto('/home');
    const menu = page.getByRole('menu').first();
    await expect(menu).toContainText(APARTMENTS);
    await expect(menu).toContainText(t('reservations', 'title'));
    await expect(menu).toContainText(t('incidents', 'manageTitle'));
    await expect(menu).toContainText(TEXTS.menu.users);
    await expect(menu).toContainText(LOGS);
  });
});
