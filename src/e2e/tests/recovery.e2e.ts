// Libraries
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Config
import { ACCOUNTS, PASSWORD } from '../support/config';
import { loginThroughForm } from '../support/login';
import { clearMailbox, readVerificationCode } from '../support/mail';
import { TEXTS } from '../support/texts';

const TEMPORARY_PASSWORD = 'Recovery2026*'; // pragma: allowlist secret

// Request a code, read it from the mail sink and set `newPassword` through the three recovery screens.
async function recoverPassword(page: Page, email: string, newPassword: string): Promise<void> {
  await clearMailbox(email);
  // A signed-in visitor is sent away from the recovery screens, so start from a clean browser session.
  await page.goto('/login');
  await page.evaluate(() => window.localStorage.clear());
  await page.goto('/passwordRecovery');
  await page.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(email);
  await page.getByRole('button', { name: TEXTS.recovery.submitButton }).click();
  await expect(page).toHaveURL(/\/validateCode/);

  // The OTP input validates by itself when the sixth digit is typed.
  const codeInput = page.getByRole('textbox').first();
  await expect(codeInput).toBeVisible();
  const code = await readVerificationCode(email);
  await codeInput.click();
  await page.keyboard.type(code, { delay: 80 });
  await expect(page).toHaveURL(/\/newPassword/, { timeout: 15_000 });

  await page.getByPlaceholder(TEXTS.recovery.newPasswordPlaceholder).fill(newPassword);
  await page.getByPlaceholder(TEXTS.recovery.confirmPasswordPlaceholder).fill(newPassword);
  await page.getByRole('button', { name: TEXTS.recovery.changeButton }).click();
  await expect(page).toHaveURL(/\/login/);
}

// Own account (ACCOUNTS.recovery): the password is changed through recovery and put back at the end, even if a step
// fails, so the data is the same after the test (AC3).
test('recovers the password with a mailed code and logs in with it (AC3)', async ({ page }) => {
  const { email } = ACCOUNTS.recovery;
  let failure: unknown;
  try {
    await recoverPassword(page, email, TEMPORARY_PASSWORD);
    await loginThroughForm(page, email, TEMPORARY_PASSWORD);
  } catch (error) {
    failure = error;
  }
  // The restore runs either way, and its own failure must not hide the one of the test.
  await recoverPassword(page, email, PASSWORD).catch((error: unknown) => {
    failure ??= error;
  });
  if (failure) throw failure;
  await loginThroughForm(page, email);
});
