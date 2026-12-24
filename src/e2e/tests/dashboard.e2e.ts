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

  test('sees only what is theirs, with "my reservations" instead of "to approve" (RF08)', async ({
    page,
  }) => {
    await page.goto('/home');
    await expect(page.getByText(tile('tiles.myPending')).first()).toBeVisible();
    await expect(page.getByText(tile('tiles.toApprove'))).toHaveCount(0);
    await expect(page.getByText(tile('tiles.withoutResidents'))).toHaveCount(0);
    await page.getByRole('link', { name: tile('tiles.myPending') }).click();
    await expect(page).toHaveURL(/\/reservations\?status=pending/);
  });
});
