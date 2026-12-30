// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { apiAs, jsonOf, runId } from '../support/api';
import { t } from '../support/texts';
import { expectToast, expectToastGone } from '../support/ui';

const ID = runId();
const TOWER = 'QA';
const NUMBER = ID;
const RESIDENT = `Resident QA ${ID}`;
const label = { tower: TOWER, number: NUMBER };
let residentUserId = 0;

test.setTimeout(60_000);
test.use({ storageState: ACCOUNTS.admin.storage });

// The seed has no free resident, so the test brings its own and removes it at the end.
test.beforeAll(async () => {
  const admin = await apiAs('admin');
  const roles = await jsonOf<{ id: number; key: string }[]>(await admin.get('role/get-all'));
  const role = roles.find(({ key }) => key === 'resident');
  if (!role) throw new Error('The resident role is missing');
  const user = await jsonOf<{ id: number }>(
    await admin.post('user/create-user', {
      data: {
        name: RESIDENT,
        nickName: `qa.${ID}`,
        email: `qa.${ID}@example.com`,
        roleId: role.id,
      },
    })
  );
  residentUserId = user.id;
  await admin.dispose();
});

test.afterAll(async () => {
  const admin = await apiAs('admin');
  const list = await jsonOf<{ items: { id: number; residents: { userId: number }[] }[] }>(
    await admin.get('apartment/list', { params: { search: NUMBER, limit: 20 } })
  );
  for (const { id, residents } of list.items) {
    for (const { userId } of residents) await admin.delete(`apartment/${id}/residents/${userId}`);
    await admin.delete(`apartment/${id}`);
  }
  await admin.delete(`user/${residentUserId}`);
  await admin.dispose();
});

test('admin creates an apartment, assigns and removes a resident, edits it and deletes it (RF03)', async ({
  page,
}) => {
  await page.goto('/apartments');
  await page.getByRole('button', { name: t('apartments', 'create') }).click();
  await page.locator('#apartment-tower').fill(TOWER);
  await page.locator('#apartment-number').fill(NUMBER);
  await page.locator('#apartment-floor').fill('3');
  await page.getByRole('button', { name: t('apartments', 'form.save') }).click();
  await expectToast(page, t('apartments', 'toast.created'));

  await page.getByPlaceholder(t('apartments', 'search')).fill(NUMBER);
  await page.getByRole('button', { name: t('apartments', 'actions.residents', label) }).click();
  await page.getByRole('combobox', { name: t('apartments', 'residents.user') }).click();
  await page
    .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
    .getByText(RESIDENT, { exact: true })
    .click();
  await page.getByRole('button', { name: t('apartments', 'residents.add'), exact: true }).click();
  await expectToast(page, t('apartments', 'toast.residentAdded'));

  await page
    .getByRole('button', { name: t('apartments', 'residents.remove', { name: RESIDENT }) })
    .click();
  await page
    .getByRole('button', { name: t('apartments', 'residents.removeYes'), exact: true })
    .click();
  await expectToast(page, t('apartments', 'toast.residentRemoved'));
  // The remove button is gone, so the focus fell to the page: put it back inside the modal before closing it.
  await page.getByRole('combobox', { name: t('apartments', 'residents.user') }).focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expectToastGone(page, t('apartments', 'toast.residentRemoved'));

  await page.getByRole('button', { name: t('apartments', 'actions.edit', label) }).click();
  await page.locator('#apartment-floor').fill('5');
  await page.getByRole('button', { name: t('apartments', 'form.save') }).click();
  await expectToast(page, t('apartments', 'toast.updated'));
  await expectToastGone(page, t('apartments', 'toast.updated'));

  await page.getByRole('button', { name: t('apartments', 'actions.delete', label) }).click();
  await page.getByRole('button', { name: t('apartments', 'delete.confirm'), exact: true }).click();
  await expectToast(page, t('apartments', 'toast.removed'));
  await expect(page.getByText(t('apartments', 'noResults'))).toBeVisible();
});

test('a duplicated apartment in the same tower is refused with a message (RF03)', async ({
  page,
}) => {
  const admin = await apiAs('admin');
  await jsonOf(
    await admin.post('apartment/create', { data: { tower: TOWER, number: NUMBER, floor: 2 } })
  );
  await admin.dispose();

  await page.goto('/apartments');
  await page.getByRole('button', { name: t('apartments', 'create') }).click();
  await page.locator('#apartment-tower').fill(TOWER);
  await page.locator('#apartment-number').fill(NUMBER);
  await page.locator('#apartment-floor').fill('2');
  await page.getByRole('button', { name: t('apartments', 'form.save') }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
});
