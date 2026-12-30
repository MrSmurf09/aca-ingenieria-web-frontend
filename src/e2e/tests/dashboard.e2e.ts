// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { t } from '../support/texts';

// The tile that carries a count ("Apartments without residents (of {{total}})") is matched by its fixed start.
const tile = (key: string): RegExp =>
  new RegExp((t('home', key).split('{{')[0] ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

test.describe('admin', () => {
  test.use({ storageState: ACCOUNTS.admin.storage });

  test('sees the four sections and a tile leads to the filtered list (RF08)', async ({ page }) => {
    await page.goto('/home');
    for (const key of [
      'tiles.visitsToday',
      'tiles.inside',
      'tiles.toApprove',
      'tiles.openIncidents',
      'tiles.withoutResidents',
    ]) {
      await expect(page.getByText(tile(key)).first()).toBeVisible();
    }
    await page.getByRole('link', { name: tile('tiles.inside') }).click();
    await expect(page).toHaveURL(/\/visits\?status=inside/);
  });
});

test.describe('porter', () => {
  test.use({ storageState: ACCOUNTS.porter.storage });

  test('sees the gate sections and not the apartments (RF08)', async ({ page }) => {
    await page.goto('/home');
    await expect(page.getByText(tile('tiles.visitsToday')).first()).toBeVisible();
    await expect(page.getByText(tile('tiles.toApprove')).first()).toBeVisible();
    await expect(page.getByText(tile('tiles.withoutResidents'))).toHaveCount(0);
  });
});

test.describe('resident', () => {
  test.use({ storageState: ACCOUNTS.resident.storage });

  // The administrator took the panel out of the resident role: they start at their own modules.
  test('has no panel: the home address and the site root lead to their visits (RF08)', async ({
    page,
  }) => {
    await page.goto('/home');
    await expect(page).toHaveURL(/\/visits/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/visits/);
    await expect(page.getByText(tile('tiles.visitsToday'))).toHaveCount(0);
  });
});
