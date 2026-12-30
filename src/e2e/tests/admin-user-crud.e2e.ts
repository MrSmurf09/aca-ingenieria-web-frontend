// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS, WEB_URL } from '../support/config';
import { TEXTS } from '../support/texts';
import { readActivationLink } from '../support/mail';
import type { Page } from '@playwright/test';

// The administrator creates the user; the new user signs in on a clean context.
test.use({ storageState: ACCOUNTS.admin.storage });
test.setTimeout(90_000);

// A context opened by hand inherits the administrator's session from test.use, so the other users start empty.
const EMPTY_SESSION = { cookies: [], origins: [] };

// Screenshots of the layout go with the failure artifacts (ignored by git).
const SHOTS = 'test-results/admin-user-crud';
// One account per run: deleted users keep their email reserved.
const RUN = Date.now().toString(36);
const newUser = (kind: string) => ({
  name: `Usuario ${kind} ${RUN}`,
  nickName: `${kind}${RUN}`,
  email: `${kind}.${RUN}@example.com`,
});
const NEW_PASSWORD = 'Secure*Pass2026'; // pragma: allowlist secret

type NewUser = ReturnType<typeof newUser>;

const fillAndSubmit = async (page: Page, user: NewUser, shot: string) => {
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: TEXTS.usersList.title })).toBeVisible();
  await page.getByRole('button', { name: TEXTS.userCrud.createButton }).click();
  await page.getByPlaceholder(TEXTS.userCrud.namePlaceholder).fill(user.name);
  await page.getByPlaceholder(TEXTS.userCrud.nickNamePlaceholder).fill(user.nickName);
  await page.getByPlaceholder(TEXTS.userCrud.emailPlaceholder).fill(user.email);
  await page.locator('#create-user-role').click();
  await page.locator('.ant-select-item-option').last().click();
  await page.screenshot({ path: `${SHOTS}/${shot}-create-modal.png` });
  await page.getByRole('button', { name: TEXTS.userCrud.submit }).click();
  await expect(page.getByText(TEXTS.userCrud.successTitle)).toBeVisible();
  await expect(
    page.getByText(TEXTS.userCrud.sentText.replace('{{email}}', user.email))
  ).toBeVisible();
  // The password is not shown unless the administrator asks for the backup.
  await expect(page.getByTestId('temporary-password')).toHaveCount(0);
};

const deleteFromList = async (page: Page, user: NewUser) => {
  await page.goto('/admin/users');
  await page.getByPlaceholder(TEXTS.usersList.searchPlaceholder).fill(user.email);
  const deleteButton = page
    .getByRole('button', { name: TEXTS.userCrud.deleteAction.replace('{{name}}', user.name) })
    .first();
  await expect(deleteButton).toBeVisible();
  await deleteButton.click();
  await expect(page.getByText(TEXTS.userCrud.deleteTitle)).toBeVisible();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: TEXTS.userCrud.deleteConfirm, exact: true }).click();
  await expect(page.getByText(TEXTS.userCrud.noResults)).toBeVisible();
};

test('creates a user, who activates the account with the emailed link, then deletes the user (AC10)', async ({
  page,
  browser,
}) => {
  const user = newUser('crud');
  await fillAndSubmit(page, user, 'link');
  await page.screenshot({ path: `${SHOTS}/link-create-success.png` });
  await page.getByRole('button', { name: TEXTS.userCrud.done }).click();

  // The list marks the account as pending until the person activates it.
  await page.getByPlaceholder(TEXTS.usersList.searchPlaceholder).fill(user.email);
  await expect(page.getByText(TEXTS.userCrud.pendingTag).first()).toBeVisible();

  const link = await readActivationLink(user.email);
  const context = await browser.newContext({
    baseURL: WEB_URL,
    locale: 'es-ES',
    storageState: EMPTY_SESSION,
  });
  const other = await context.newPage();
  try {
    await other.goto(link);
    await expect(other.getByText(TEXTS.activate.title)).toBeVisible();
    // The token is taken out of the address bar as soon as the page has read it.
    await expect(other).toHaveURL(/\/activate$/);
    await other.getByPlaceholder(TEXTS.passwordChange.newPlaceholder).fill(NEW_PASSWORD);
    await other.getByPlaceholder(TEXTS.passwordChange.confirmPlaceholder).fill(NEW_PASSWORD);
    await other.screenshot({ path: `${SHOTS}/activate-form.png` });
    await other.getByRole('button', { name: TEXTS.activate.submit }).click();

    // It is signed in at once with the chosen password, and is not asked to change it.
    // The new user has the last role of the list, the resident, who has no panel and starts at their visits.
    await expect(other).toHaveURL(/\/(home|visits)/);

    // The link works once: using it again answers the generic message.
    await other.goto(link);
    await other.getByPlaceholder(TEXTS.passwordChange.newPlaceholder).fill(NEW_PASSWORD);
    await other.getByPlaceholder(TEXTS.passwordChange.confirmPlaceholder).fill(NEW_PASSWORD);
    await other.getByRole('button', { name: TEXTS.activate.submit }).click();
    await expect(other.getByText(TEXTS.activate.invalidTitle)).toBeVisible();
    await other.screenshot({ path: `${SHOTS}/activate-invalid.png` });
  } finally {
    await context.close();
  }

  await deleteFromList(page, user);
});

test('backup: the administrator generates a temporary password, which forces the change at the first login (AC10)', async ({
  page,
  browser,
}) => {
  const user = newUser('tmp');
  await fillAndSubmit(page, user, 'backup');
  await page.getByRole('button', { name: TEXTS.userCrud.generatePassword }).click();

  // The temporary password is shown once, masked until the eye button is pressed.
  const secret = page.getByTestId('temporary-password');
  await expect(secret).not.toContainText(/[A-Za-z0-9]/);
  await page.getByRole('button', { name: TEXTS.userCrud.showPassword }).click();
  const temporaryPassword = ((await secret.textContent()) ?? '').trim();
  expect(temporaryPassword.length).toBeGreaterThanOrEqual(16);
  await page.screenshot({ path: `${SHOTS}/backup-password.png` });
  await page.getByRole('button', { name: TEXTS.userCrud.done }).click();

  const context = await browser.newContext({
    baseURL: WEB_URL,
    locale: 'es-ES',
    storageState: EMPTY_SESSION,
  });
  const other = await context.newPage();
  try {
    await other.goto('/login');
    await other.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(user.email);
    await other.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(temporaryPassword);
    await other.getByRole('button', { name: TEXTS.login.submitButton }).click();
    await expect(other).toHaveURL(/\/password-change-required/);
    await expect(other.getByRole('heading', { name: TEXTS.passwordChange.title })).toBeVisible();

    await other.getByPlaceholder(TEXTS.passwordChange.currentPlaceholder).fill(temporaryPassword);
    await other.getByPlaceholder(TEXTS.passwordChange.newPlaceholder).fill(NEW_PASSWORD);
    await other.getByPlaceholder(TEXTS.passwordChange.confirmPlaceholder).fill(NEW_PASSWORD);
    await other.getByRole('button', { name: TEXTS.passwordChange.submit }).click();
    await expect(other).toHaveURL(/\/login/);

    await other.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(user.email);
    await other.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(NEW_PASSWORD);
    await other.getByRole('button', { name: TEXTS.login.submitButton }).click();
    // The new user has the last role of the list, the resident, who has no panel and starts at their visits.
    await expect(other).toHaveURL(/\/(home|visits)/);
  } finally {
    await context.close();
  }

  await deleteFromList(page, user);

  // The deleted user can no longer sign in.
  const gone = await browser.newContext({
    baseURL: WEB_URL,
    locale: 'es-ES',
    storageState: EMPTY_SESSION,
  });
  const lastPage = await gone.newPage();
  try {
    await lastPage.goto('/login');
    await lastPage.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(user.email);
    await lastPage.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(NEW_PASSWORD);
    await lastPage.getByRole('button', { name: TEXTS.login.submitButton }).click();
    await expect(lastPage.getByText(TEXTS.passwordChange.invalidCredentials)).toBeVisible();
    await expect(lastPage).toHaveURL(/\/login/);
  } finally {
    await gone.close();
  }
});
