// Libraries
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

// Config
import { ACCOUNTS } from '../support/config';
import { t } from '../support/texts';

const TITLE = t('logs', 'title');

// With E2E_SCREENSHOTS=1 the detail drawer is also saved as a picture (evidence of the QA matrix).
const SHOTS_DIR = process.env['E2E_SCREENSHOTS']
  ? // cspell:disable-next-line
    path.resolve(process.env['E2E_EVIDENCE_DIR'] ?? '../../.sdd/06-qa/evidencias/responsive')
  : null;

test.describe('admin', () => {
  test.use({ storageState: ACCOUNTS.admin.storage });

  test('reads the audit trail, filters it by module and opens an entry without any secret (AC1, AC3)', async ({
    page,
  }) => {
    await page.goto('/home');
    await page.getByRole('menuitem', { name: TITLE, exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/logs/);
    await expect(page.getByRole('heading', { name: TITLE, level: 1 })).toBeVisible();

    // The sign-ins of the setup are in the trail, so there is always an authentication entry.
    await page.getByRole('combobox', { name: t('logs', 'columns.module') }).click();
    await page
      .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
      .locator('.ant-select-item-option[title="authentication"]')
      .click();
    await expect(page).toHaveURL(/module=authentication/);
    const open = page
      .getByRole('button', { name: new RegExp(`^${t('logs', 'openAction', { name: '.*' })}$`) })
      .first();
    await expect(open).toBeVisible();
    await open.click();

    const drawer = page.getByRole('dialog');
    await expect(drawer.getByText(t('logs', 'detail.activityTitle'))).toBeVisible();
    await expect(drawer.getByText(/authentication/).first()).toBeVisible();
    if (SHOTS_DIR) {
      mkdirSync(SHOTS_DIR, { recursive: true });
      await expect(drawer.getByText(t('logs', 'detail.body'))).toBeVisible();
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'logs-detail-1280.png'),
        animations: 'disabled',
      });
    }
    const shown = await drawer.innerText();
    // A secret field may appear by name (the body of a logout has `refreshToken`) but never with its value.
    expect(shown).not.toMatch(/eyJ[\w-]+\.[\w-]+\.[\w-]+/);
    expect(shown).not.toContain('Password2026');
    expect(shown).not.toMatch(/"(password|refreshToken|token|code)":\s*"(?!\[REDACTED\])/i);
  });

  test('keeps the filters in the URL and clears them in one step', async ({ page }) => {
    await page.goto('/admin/logs?result=failure&q=nothing-will-match-this');

    await expect(page.getByText(t('logs', 'noResults'))).toBeVisible();
    await page.getByRole('button', { name: t('logs', 'clearFilters') }).click();

    await expect(page).not.toHaveURL(/result=|q=/);
    await expect(page.getByText(t('logs', 'noResults'))).toHaveCount(0);
  });

  test('shows the errors tab with its own filters', async ({ page }) => {
    await page.goto('/admin/logs');
    await page.getByRole('tab', { name: t('logs', 'tabs.errors') }).click();

    await expect(page).toHaveURL(/tab=errors/);
    await expect(page.getByRole('combobox', { name: t('logs', 'columns.level') })).toBeVisible();
    await expect(page.getByPlaceholder(t('logs', 'searchErrors'))).toBeVisible();
  });
});
