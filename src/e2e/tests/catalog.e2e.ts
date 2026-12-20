// Libraries
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { TEXTS } from '../support/texts';

test.use({ storageState: ACCOUNTS.admin.storage });

// The test renames an action by appending this suffix and always renames it back.
const SUFFIX = ' E2E';

async function renameAction(page: Page, from: string, to: string): Promise<void> {
  await page.getByRole('button', { name: `${TEXTS.catalog.edit} ${from}`, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(TEXTS.catalog.nameLabel).fill(to);
  await dialog.getByRole('button', { name: TEXTS.catalog.save }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('cell', { name: to, exact: true })).toBeVisible();
}

// Names of the "<edit> <action>" buttons once the table has loaded.
async function actionNames(page: Page): Promise<string[]> {
  const buttons = page.getByRole('button', { name: new RegExp(`^${TEXTS.catalog.edit} `) });
  await expect(buttons.first()).toBeVisible();
  const labels = await Promise.all(
    (await buttons.all()).map((button) => button.getAttribute('aria-label'))
  );
  return labels.map((label) => (label ?? '').replace(`${TEXTS.catalog.edit} `, ''));
}

test('renames an action, sees it in the table, and renames it back (AC5)', async ({ page }) => {
  await page.goto('/admin/catalog?tab=actions');

  // A failed earlier run may have left the suffix behind: put it right first, so the data starts as seeded.
  const stuck = (await actionNames(page)).find((name) => name.endsWith(SUFFIX));
  if (stuck) await renameAction(page, stuck, stuck.slice(0, -SUFFIX.length));

  const original = (await actionNames(page))[0] ?? '';
  expect(original).not.toBe('');

  try {
    await renameAction(page, original, `${original}${SUFFIX}`);
  } finally {
    // Restore through the UI even if an assertion above failed; wait for the table before looking for the button.
    await page.goto('/admin/catalog?tab=actions');
    const renamed = `${original}${SUFFIX}`;
    if ((await actionNames(page)).includes(renamed)) await renameAction(page, renamed, original);
  }

  expect(await actionNames(page)).toContain(original);
  expect((await actionNames(page)).some((name) => name.endsWith(SUFFIX))).toBe(false);
});
