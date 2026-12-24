// Libraries
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { apiAs, daysFromToday, jsonOf, runId } from '../support/api';
import { t } from '../support/texts';
import { expectToast, pageAs, pickOption } from '../support/ui';

const AREA = `Area QA ${runId()}`;
const DAY = daysFromToday(3);
let areaId = 0;

// Flows with two signed-in roles: more than the default 30 s on a busy machine.
test.setTimeout(60_000);
test.use({ storageState: ACCOUNTS.resident.storage });

test.beforeAll(async () => {
  const admin = await apiAs('admin');
  const area = await jsonOf<{ id: number }>(
    await admin.post('common-area/create', {
      data: {
        name: AREA,
        description: 'Test area',
        capacity: 10,
        openTime: '08:00',
        closeTime: '20:00',
        requiresApproval: true,
        isActive: true,
      },
    })
  );
  areaId = area.id;
  await admin.dispose();
});

test.afterAll(async () => {
  const admin = await apiAs('admin');
  const list = await jsonOf<{ items: { id: number; areaId?: number; commonAreaId?: number }[] }>(
    await admin.get('reservation/list', { params: { limit: 100 } })
  );
  for (const item of list.items) {
    if ((item.areaId ?? item.commonAreaId) !== areaId) continue;
    await admin.post(`reservation/${item.id}/cancel`);
    await admin.delete(`reservation/${item.id}`);
  }
  await admin.delete(`common-area/${areaId}`);
  await admin.dispose();
});

async function book(page: Page, start: string, end: string): Promise<void> {
  await page.getByRole('button', { name: t('reservations', 'create') }).click();
  await pickOption(page, 'reservation-area', AREA);
  const date = page.locator('#reservation-date');
  await date.fill(DAY);
  await date.press('Enter');
  await page.locator('#reservation-start').fill(start);
  await page.locator('#reservation-end').fill(end);
  await page.getByRole('button', { name: t('reservations', 'form.book') }).click();
}

test('resident books, an overlapping booking is refused, admin approves, resident cancels (RF06)', async ({
  page,
  browser,
}) => {
  await page.goto('/reservations');
  await book(page, '10:00', '11:00');
  await expectToast(page, t('reservations', 'toast.created'));
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await book(page, '10:30', '11:30');
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: t('reservations', 'form.cancel'), exact: true })
    .click();

  const admin = await pageAs(browser, ACCOUNTS.admin.storage);
  await admin.goto('/reservations');
  await admin
    .getByRole('button', { name: t('reservations', 'actions.approve', { area: AREA }) })
    .click();
  await expectToast(admin, t('reservations', 'toast.approved'));
  await admin.context().close();

  await page.reload();
  await page
    .getByRole('button', { name: t('reservations', 'actions.cancel', { area: AREA }) })
    .click();
  await page.getByRole('button', { name: t('reservations', 'confirm.cancelYes') }).click();
  await expectToast(page, t('reservations', 'toast.cancelled'));
});

test('a booking outside the hours of the area shows its error (RF06)', async ({ page }) => {
  await page.goto('/reservations');
  await book(page, '21:00', '22:00');
  await expect(
    page.getByText(t('reservations', 'form.outsideHours', { open: '08:00', close: '20:00' }))
  ).toBeVisible();
});
