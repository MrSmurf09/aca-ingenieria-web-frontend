// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { t } from '../support/texts';

const REQUIRED = t('visits', 'form.required');

test.describe('resident', () => {
  test.use({ storageState: ACCOUNTS.resident.storage });

  test('visit form: required fields show their message and the text has a counter (RNF01)', async ({
    page,
  }) => {
    await page.goto('/visits');
    await page.getByRole('button', { name: t('visits', 'create') }).click();
    await page.getByRole('button', { name: t('visits', 'form.save') }).click();
    await expect(page.getByText(REQUIRED).first()).toBeVisible();

    const name = page.locator('#visit-visitorName');
    await name.fill('x'.repeat(300));
    const max = Number(await name.getAttribute('maxlength'));
    expect(max).toBeGreaterThan(0);
    expect((await name.inputValue()).length).toBe(max);
    await expect(
      page
        .getByText(`${max} / ${max}`)
        .or(page.getByText(`${max}/${max}`))
        .first()
    ).toBeVisible();
  });

  test('incident form: title and description are required (RF07)', async ({ page }) => {
    await page.goto('/incidents');
    await page.getByRole('button', { name: t('incidents', 'create') }).click();
    await page.getByRole('button', { name: t('incidents', 'form.save') }).click();
    await expect(page.getByText(t('incidents', 'form.required')).first()).toBeVisible();
  });

  test('reservation form: the end must come after the start (RF06)', async ({ page }) => {
    await page.goto('/reservations');
    await page.getByRole('button', { name: t('reservations', 'create') }).click();
    await page.locator('#reservation-start').fill('15:00');
    await page.locator('#reservation-end').fill('14:00');
    await page.getByRole('button', { name: t('reservations', 'form.book') }).click();
    await expect(page.getByText(t('reservations', 'form.endAfterStart'))).toBeVisible();
  });
});

test.describe('admin', () => {
  test.use({ storageState: ACCOUNTS.admin.storage });

  test('apartment form: required fields and a whole floor number (RF03)', async ({ page }) => {
    await page.goto('/apartments');
    await page.getByRole('button', { name: t('apartments', 'create') }).click();
    await page.getByRole('button', { name: t('apartments', 'form.save') }).click();
    await expect(page.getByText(t('apartments', 'form.required')).first()).toBeVisible();

    await page.locator('#apartment-floor').fill('2.5');
    await page.getByRole('button', { name: t('apartments', 'form.save') }).click();
    await expect(page.getByText(t('apartments', 'form.floorRange'))).toBeVisible();
  });

  test('common area form: the closing time must come after the opening (RF05)', async ({
    page,
  }) => {
    await page.goto('/reservations');
    await page.getByRole('tab', { name: t('reservations', 'tabs.areas') }).click();
    await page.getByRole('button', { name: t('reservations', 'areas.create') }).click();
    await page.getByLabel(t('reservations', 'areaForm.openTime')).fill('20:00');
    await page.getByLabel(t('reservations', 'areaForm.closeTime')).fill('08:00');
    await page.getByRole('button', { name: t('reservations', 'form.save') }).click();
    await expect(page.getByText(t('reservations', 'areaForm.closeAfterOpen'))).toBeVisible();
  });
});
