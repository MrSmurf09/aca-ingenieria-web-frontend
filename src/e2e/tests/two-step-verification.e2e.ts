// Libraries
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Config
import { ACCOUNTS, API_URL, PASSWORD } from '../support/config';
import { TEXTS } from '../support/texts';
import { base32Decode, totp, totpStep, waitForStepAfter } from '../support/totp';

// Own account (ACCOUNTS.mfa): while it is enrolled its login asks for a code, so no other test may use it. Needs the
// backend running with MFA_ENABLED=true and a valid MFA_ENCRYPTION_KEY. Never run in parallel with itself.
test.use({ storageState: { cookies: [], origins: [] } });
test.setTimeout(240_000);

// What the run learned about the account, so the cleanup can turn the second factor off even if a step failed.
interface Enrollment {
  secret: string;
  recoveryCodes: string[];
  // The step of the last app code the backend accepted (it refuses a code of an older or the same step).
  lastStep: number;
}

// A run killed half way (the backend restarting, a timeout) would leave the account asking for a code nobody has, so the
// secret is written down as soon as it is known and the next run turns that second factor off before it starts.
const PENDING_FILE = 'e2e/.auth/mfa-pending-secret.txt';

const readPendingSecret = (): string | null => {
  try {
    return readFileSync(PENDING_FILE, 'utf8').trim() || null;
  } catch {
    return null;
  }
};

const savePendingSecret = (secret: string): void => {
  mkdirSync('e2e/.auth', { recursive: true });
  writeFileSync(PENDING_FILE, secret);
};

const clearPendingSecret = (): void => rmSync(PENDING_FILE, { force: true });

const submitCredentials = async (page: Page): Promise<void> => {
  await page.goto('/login');
  await page.getByLabel(TEXTS.login.emailLabel, { exact: true }).fill(ACCOUNTS.mfa.email);
  await page.getByPlaceholder(TEXTS.login.passwordPlaceholder).fill(PASSWORD);
  await page.getByRole('button', { name: TEXTS.login.submitButton }).click();
};

// A code of a step the backend has not seen: it waits for the next 30-second window when the last one was used.
const freshAppCode = async (enrollment: Enrollment): Promise<string> => {
  enrollment.lastStep = await waitForStepAfter(enrollment.lastStep);
  return totp(enrollment.secret);
};

const logout = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: TEXTS.navbar.userMenu }).click();
  await page.getByRole('menuitem', { name: TEXTS.navbar.logout }).click();
  await expect(page).toHaveURL(/\/login/);
};

// Turns the second factor off through the API when the UI part of the test did not get to do it, so an aborted run never
// leaves the account asking for a code that nobody has.
async function disableThroughApi(enrollment: Enrollment): Promise<void> {
  const credential = Buffer.from(PASSWORD).toString('base64');
  const json = { 'content-type': 'application/json' };

  const login = await fetch(`${API_URL}/authentication/login`, {
    method: 'POST',
    headers: { ...json, 'credential-auth': credential },
    body: JSON.stringify({ email: ACCOUNTS.mfa.email }),
  });
  const answer = (await login.json()) as { token?: string; challengeToken?: string } | false;
  if (!answer) return;
  let token: string | undefined = answer.token;
  if (!token && answer.challengeToken) {
    const verified = await fetch(`${API_URL}/authentication/mfa`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({
        challengeToken: answer.challengeToken,
        code: await freshAppCode(enrollment),
      }),
    });
    const session = (await verified.json()) as { token?: string } | false;
    token = session ? session.token : undefined;
  }
  if (!token) return;

  await fetch(`${API_URL}/mfa/disable`, {
    method: 'POST',
    headers: {
      ...json,
      authorization: `Bearer ${token}`,
      'credential-auth': credential,
      'idempotency-key': crypto.randomUUID(),
    },
    body: JSON.stringify({ code: await freshAppCode(enrollment) }),
  });
}

test('enrolls, signs in with an app code and a recovery code (once), then disables (AC11)', async ({
  page,
}) => {
  const enrollment: Enrollment = { secret: '', recoveryCodes: [], lastStep: totpStep() - 1 };
  let isEnrolled = false;

  const leftover = readPendingSecret();
  if (leftover) {
    await disableThroughApi({ secret: leftover, recoveryCodes: [], lastStep: totpStep() - 1 });
    clearPendingSecret();
  }

  try {
    // Enroll: the text key is read from the screen, as a person without a camera would.
    await submitCredentials(page);
    await expect(page).toHaveURL(/\/home/);
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: TEXTS.twoStep.sectionTitle })).toBeVisible();
    await page.getByRole('button', { name: TEXTS.twoStep.enableButton }).click();
    // A wrong password (one attempt, far from the lockout) keeps the modal on the password step with the generic alert.
    await page
      .getByRole('dialog')
      .getByLabel(TEXTS.twoStep.setupPasswordLabel)
      .fill(`${PASSWORD}-wrong`);
    await page.getByRole('button', { name: TEXTS.twoStep.setupPasswordSubmit }).click();
    await expect(page.getByRole('alert')).toContainText(TEXTS.twoStep.setupPasswordError);
    await expect(page.getByRole('img', { name: TEXTS.twoStep.qrLabel })).toHaveCount(0);
    await page.getByRole('dialog').getByLabel(TEXTS.twoStep.setupPasswordLabel).fill(PASSWORD);
    await page.getByRole('button', { name: TEXTS.twoStep.setupPasswordSubmit }).click();
    await expect(page.getByRole('img', { name: TEXTS.twoStep.qrLabel })).toBeVisible();
    const keyText = (await page.locator('.mfa-setup__key-value').textContent()) ?? '';
    enrollment.secret = keyText.replace(/\s+/g, '');
    savePendingSecret(enrollment.secret);
    expect(base32Decode(enrollment.secret).length).toBeGreaterThan(0);

    await page.getByRole('button', { name: TEXTS.twoStep.next }).click();
    await page.getByLabel(TEXTS.twoStep.setupCodeLabel).fill(await freshAppCode(enrollment));
    // Set before the click: from here on the backend may have turned the second factor on, whatever happens next.
    isEnrolled = true;
    await page.getByRole('button', { name: TEXTS.twoStep.confirmButton }).click();
    await expect(page.getByText(TEXTS.twoStep.codesTitle).first()).toBeVisible();

    // Save the recovery codes, then close the modal (only possible once the box is ticked).
    enrollment.recoveryCodes = await page.locator('.recovery-codes__code').allTextContents();
    expect(enrollment.recoveryCodes.length).toBeGreaterThan(1);
    await page.getByRole('checkbox', { name: TEXTS.twoStep.savedCheckbox }).check();
    await page.getByRole('button', { name: TEXTS.twoStep.done }).click();
    await expect(page.getByText(TEXTS.twoStep.statusEnabled)).toBeVisible();
    await logout(page);

    // Sign in with an app code of the next step (the one used at enrollment is spent).
    await submitCredentials(page);
    await page.getByLabel(TEXTS.mfaLogin.appCodeLabel).fill(await freshAppCode(enrollment));
    await expect(page).toHaveURL(/\/home/);
    await logout(page);

    // Sign in with a recovery code.
    const [recoveryCode] = enrollment.recoveryCodes;
    if (!recoveryCode) throw new Error('No recovery code was shown');
    await submitCredentials(page);
    await page.getByRole('button', { name: TEXTS.mfaLogin.useRecovery }).click();
    await page.getByLabel(TEXTS.mfaLogin.recoveryCodeLabel).fill(recoveryCode);
    await page.getByRole('button', { name: TEXTS.mfaLogin.submitButton }).click();
    await expect(page).toHaveURL(/\/home/);
    await logout(page);

    // The same recovery code works once: the second time the step stays open with the error.
    await submitCredentials(page);
    await page.getByRole('button', { name: TEXTS.mfaLogin.useRecovery }).click();
    await page.getByLabel(TEXTS.mfaLogin.recoveryCodeLabel).fill(recoveryCode);
    await page.getByRole('button', { name: TEXTS.mfaLogin.submitButton }).click();
    await expect(page.getByRole('alert')).toContainText(TEXTS.mfaLogin.invalidCodeError);
    await expect(page).not.toHaveURL(/\/home/);

    // Disable: password plus a fresh app code; the backend ends every session with it.
    await submitCredentials(page);
    await page.getByLabel(TEXTS.mfaLogin.appCodeLabel).fill(await freshAppCode(enrollment));
    await expect(page).toHaveURL(/\/home/);
    await page.goto('/settings');
    await page.getByRole('button', { name: TEXTS.twoStep.disableButton }).click();
    await page.getByRole('dialog').getByLabel(TEXTS.twoStep.passwordLabel).fill(PASSWORD);
    await page
      .getByRole('dialog')
      .getByLabel(TEXTS.twoStep.codeLabel)
      .fill(await freshAppCode(enrollment));
    await page
      .getByRole('dialog')
      .getByRole('button', { name: TEXTS.twoStep.disableSubmit })
      .click();
    await expect(page).toHaveURL(/\/login/);
    isEnrolled = false;

    // With the second factor off the login goes straight in again.
    await submitCredentials(page);
    await expect(page).toHaveURL(/\/home/);
  } finally {
    if (isEnrolled) await disableThroughApi(enrollment).catch(() => undefined);
    if (!isEnrolled) clearPendingSecret();
  }
});
