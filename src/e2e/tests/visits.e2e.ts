// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { apiAs, daysFromToday, jsonOf, runId } from '../support/api';
import { t } from '../support/texts';
import { expectToast, pageAs } from '../support/ui';

const ID = runId();
const NAME = `Visitor QA ${ID}`;
const STRANGER = `Stranger QA ${ID}`;

// Flows with two signed-in roles: more than the default 30 s on a busy machine.
test.setTimeout(60_000);
test.use({ storageState: ACCOUNTS.resident.storage });

// Leaves no visit behind: one still inside leaves through the gate first, because only finished ones can be deleted.
test.afterAll(async () => {
  const admin = await apiAs('admin');
  const porter = await apiAs('porter');
  for (const search of [NAME, STRANGER]) {
    const list = await jsonOf<{ items: { id: number; status: string }[] }>(
      await admin.get('visit/list', { params: { search, limit: 20 } })
    );
    for (const { id, status } of list.items) {
      if (status === 'inside') await porter.post(`visit/${id}/check-out`);
      await admin.delete(`visit/${id}`);
    }
  }
  await porter.dispose();
  await admin.dispose();
});

test('resident announces a visit, the porter registers the entry and exit, the resident sees it (RF04)', async ({
  page,
  browser,
}) => {
  await page.goto('/visits');
  await page.getByRole('button', { name: t('visits', 'create') }).click();
  await page.locator('#visit-visitorName').fill(NAME);
  await page.locator('#visit-visitorDocument').fill(`QA${ID}`);
  await page.getByRole('button', { name: t('visits', 'form.save') }).click();
  await expectToast(page, t('visits', 'toast.created'));
  await expect(page.getByText(NAME)).toBeVisible();

  const porter = await pageAs(browser, ACCOUNTS.porter.storage);
  await porter.goto('/visits');
  await porter.getByPlaceholder(t('visits', 'search')).fill(NAME);
  await porter
    .getByRole('button', { name: t('visits', 'actions.checkInOf', { name: NAME }) })
    .click();
  await expectToast(porter, t('visits', 'toast.checkedIn'));
  await porter
    .getByRole('button', { name: t('visits', 'actions.checkOutOf', { name: NAME }) })
    .click();
  await expectToast(porter, t('visits', 'toast.checkedOut'));
  await porter.context().close();

  await page.reload();
  await expect(page.getByText(t('visits', 'status.left')).first()).toBeVisible();
});

test('a resident does not see the visits of another apartment (RNF03)', async ({ page }) => {
  const admin = await apiAs('admin');
  const apartments = await jsonOf<{
    items: { id: number; residents: { email: string }[] }[];
  }>(await admin.get('apartment/list', { params: { limit: 50 } }));
  const other = apartments.items.find(
    ({ residents }) => !residents.some(({ email }) => email === ACCOUNTS.resident.email)
  );
  if (!other) throw new Error('The seed needs a second apartment');
  await jsonOf(
    await admin.post('visit/create', {
      data: {
        visitorName: STRANGER,
        visitorDocument: `QB${ID}`,
        visitDate: daysFromToday(0),
        apartmentId: other.id,
      },
    })
  );
  await admin.dispose();

  await page.goto('/visits');
  await page.getByPlaceholder(t('visits', 'search')).fill(STRANGER);
  await expect(page.getByText(t('visits', 'noResults'))).toBeVisible();
  await expect(page.getByText(STRANGER)).toHaveCount(0);
});
