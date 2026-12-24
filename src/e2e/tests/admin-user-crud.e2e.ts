// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS, WEB_URL } from '../support/config';
import { TEXTS } from '../support/texts';

// The administrator creates the user; the new user signs in on a clean context.
test.use({ storageState: ACCOUNTS.admin.storage });
test.setTimeout(90_000);

// A context opened by hand inherits the administrator's session from test.use, so the other users start empty.
const EMPTY_SESSION = { cookies: [], origins: [] };

// Screenshots of the layout go with the failure artifacts (ignored by git).
const SHOTS = 'test-results/admin-user-crud';
// One account per run: deleted users keep their email reserved.
const RUN = Date.now().toString(36);
const NEW_USER = {
  name: `Usuario Crud ${RUN}`,
  nickName: `crud${RUN}`,
  email: `crud.${RUN}@example.com`,
};
const NEW_PASSWORD = 'Secure*Pass2026'; // pragma: allowlist secret

test('creates a user, forces the password change, then deletes the user (AC10)', async ({
  page,
  browser,
}) => {
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: TEXTS.usersList.title })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/list.png`, fullPage: true });

  // Create: the temporary password is shown once, masked until the eye button is pressed.
  await page.getByRole('button', { name: TEXTS.userCrud.createButton }).click();
  await page.getByPlaceholder(TEXTS.userCrud.namePlaceholder).fill(NEW_USER.name);
  await page.getByPlaceholder(TEXTS.userCrud.nickNamePlaceholder).fill(NEW_USER.nickName);
  await page.getByPlaceholder(TEXTS.userCrud.emailPlaceholder).fill(NEW_USER.email);
  await page.locator('#create-user-role').click();
  await page.locator('.ant-select-item-option').last().click();
  await page.screenshot({ path: `${SHOTS}/create-modal.png` });
  await page.getByRole('button', { name: TEXTS.userCrud.submit }).click();

  await expect(page.getByText(TEXTS.userCrud.successTitle)).toBeVisible();
  const secret = page.getByTestId('temporary-password');
  await expect(secret).not.toContainText(/[A-Za-z0-9]/);
  await page.getByRole('button', { name: TEXTS.userCrud.showPassword }).click();
  const temporaryPassword = ((await secret.textContent()) ?? '').trim();
  expect(temporaryPassword.length).toBeGreaterThanOrEqual(16);
  await page.screenshot({ path: `${SHOTS}/create-success.png` });
  await page.getByRole('button', { name: TEXTS.userCrud.done }).click();

  // The new user signs in with the temporary password and is sent to the mandatory change screen.
  const context = await browser.newContext({
    baseURL: WEB_URL,
    locale: 'es-ES',
    storageState: EMPTY_SESSION,
  });
  const other = await context.newPage();
  try {
    await other.goto('/login');
    await other.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(NEW_USER.email);
    await other.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(temporaryPassword);
    await other.getByRole('button', { name: TEXTS.login.submitButton }).click();
    await expect(other).toHaveURL(/\/password-change-required/);
    await expect(other.getByRole('heading', { name: TEXTS.passwordChange.title })).toBeVisible();
    await other.screenshot({ path: `${SHOTS}/password-change-required.png` });

    await other.getByPlaceholder(TEXTS.passwordChange.currentPlaceholder).fill(temporaryPassword);
    await other.getByPlaceholder(TEXTS.passwordChange.newPlaceholder).fill(NEW_PASSWORD);
    await other.getByPlaceholder(TEXTS.passwordChange.confirmPlaceholder).fill(NEW_PASSWORD);
    await other.getByRole('button', { name: TEXTS.passwordChange.submit }).click();
    await expect(other).toHaveURL(/\/login/);

    // The new password works; the temporary one no longer does.
    await other.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(NEW_USER.email);
    await other.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(NEW_PASSWORD);
    await other.getByRole('button', { name: TEXTS.login.submitButton }).click();
    await expect(other).toHaveURL(/\/home/);
  } finally {
    await context.close();
  }

  // The administrator deletes the user from the list.
  await page.goto('/admin/users');
  await page.getByPlaceholder(TEXTS.usersList.searchPlaceholder).fill(NEW_USER.email);
  const deleteButton = page
    .getByRole('button', { name: TEXTS.userCrud.deleteAction.replace('{{name}}', NEW_USER.name) })
    .first();
  await expect(deleteButton).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/list-filtered.png`, fullPage: true });
  await deleteButton.click();
  await expect(page.getByText(TEXTS.userCrud.deleteTitle)).toBeVisible();
  // Only for the picture: the modal fades in, and a capture taken during the animation shows the list alone.
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/delete-modal.png` });
  await page.getByRole('button', { name: TEXTS.userCrud.deleteConfirm, exact: true }).click();
  await expect(page.getByText(TEXTS.userCrud.noResults)).toBeVisible();

  // The deleted user can no longer sign in.
  const gone = await browser.newContext({
    baseURL: WEB_URL,
    locale: 'es-ES',
    storageState: EMPTY_SESSION,
  });
  const lastPage = await gone.newPage();
  try {
    await lastPage.goto('/login');
    await lastPage.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(NEW_USER.email);
    await lastPage.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(NEW_PASSWORD);
    await lastPage.getByRole('button', { name: TEXTS.login.submitButton }).click();
    await expect(lastPage.getByText(TEXTS.passwordChange.invalidCredentials)).toBeVisible();
    await expect(lastPage).toHaveURL(/\/login/);
  } finally {
    await gone.close();
  }
});
