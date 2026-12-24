// Libraries
import { expect } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

// Config
import { WEB_URL } from './config';

// A page signed in with a saved session, for the tests that need two roles at once (resident and porter...).
export async function pageAs(browser: Browser, storageState: string): Promise<Page> {
  const context = await browser.newContext({ baseURL: WEB_URL, locale: 'es-ES', storageState });
  return context.newPage();
}

// Picks `option` in an Ant Design select: opens it through the id of its input and clicks the entry in the dropdown.
export async function pickOption(page: Page, selectId: string, option: string): Promise<void> {
  await page.locator(`#${selectId}`).click();
  await page
    .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
    .getByText(option, { exact: true })
    .click();
}

// The success toast the app shows after an action.
export async function expectToast(page: Page, text: string): Promise<void> {
  await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
}

// Waits until the toast is gone: it floats over the top right corner and can cover the buttons of the next step.
export async function expectToastGone(page: Page, text: string): Promise<void> {
  await expect(page.getByText(text, { exact: true })).toHaveCount(0, { timeout: 15_000 });
}
