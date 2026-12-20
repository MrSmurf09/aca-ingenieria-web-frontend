// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { TEXTS } from '../support/texts';

test.describe('member', () => {
  test.use({ storageState: ACCOUNTS.member.storage });

  test('has no admin entries in the menu and is denied the admin URLs (AC4)', async ({ page }) => {
    await page.goto('/home');
    const menu = page.getByRole('menu').first();

    await expect(menu).toContainText(TEXTS.menu.home);
    await expect(menu).not.toContainText(TEXTS.menu.users);
    await expect(menu).not.toContainText(TEXTS.menu.permissions);

    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/denied/);

    await page.goto('/admin/catalog');
    await expect(page).toHaveURL(/\/denied/);
  });
});

test.describe('admin', () => {
  test.use({ storageState: ACCOUNTS.admin.storage });

  test('sees the admin entries and can open both admin pages (AC4)', async ({ page }) => {
    await page.goto('/home');
    const menu = page.getByRole('menu').first();

    await expect(menu).toContainText(TEXTS.menu.users);
    await expect(menu).toContainText(TEXTS.menu.permissions);

    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: TEXTS.usersList.title })).toBeVisible();

    await page.goto('/admin/catalog');
    await expect(page.getByRole('heading', { name: TEXTS.catalog.title })).toBeVisible();
  });
});
