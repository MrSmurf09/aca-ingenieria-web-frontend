// Libraries
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

// Config
import { PASSWORD } from './config';
import { TEXTS } from './texts';

// Logs in through the real form (Spanish texts: playwright.config.ts fixes the browser locale to es-ES).
export async function loginThroughForm(
  page: Page,
  email: string,
  password: string = PASSWORD,
  // Where the person lands: the panel, or for a role without it (the resident) their first module.
  landing: RegExp = /\/home/
): Promise<void> {
  await page.goto('/login');
  await page.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(email);
  await page.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(password);
  await page.getByRole('button', { name: TEXTS.login.submitButton }).click();
  await expect(page).toHaveURL(landing);
}
