// Libraries
import { expect, test } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { apiAs, jsonOf, runId } from '../support/api';
import { t } from '../support/texts';
import { expectToast, pageAs } from '../support/ui';

const TITLE = `Leak QA ${runId()}`;
const COMMENT = `We checked the pipe ${runId()}`;

// Flows with two signed-in roles: more than the default 30 s on a busy machine.
test.setTimeout(60_000);
test.use({ storageState: ACCOUNTS.resident.storage });

// Leaves no incident behind: a closed or resolved one can be deleted, an open or in-progress one is closed first.
test.afterAll(async () => {
  const admin = await apiAs('admin');
  const list = await jsonOf<{ items: { id: number; status: string }[] }>(
    await admin.get('incident/list', { params: { search: TITLE, limit: 20 } })
  );
  for (const { id, status } of list.items) {
    if (status === 'open')
      await admin.post(`incident/${id}/status`, { data: { status: 'in_progress' } });
    if (status === 'open' || status === 'in_progress')
      await admin.post(`incident/${id}/status`, { data: { status: 'resolved' } });
    await admin.delete(`incident/${id}`);
  }
  await admin.dispose();
});

test('resident reports, admin moves it forward and comments, resident sees both (RF07)', async ({
  page,
  browser,
}) => {
  await page.goto('/incidents');
  await page.getByRole('button', { name: t('incidents', 'create') }).click();
  await page.locator('#incident-title').fill(TITLE);
  await page.locator('#incident-description').fill('Water in the second floor hallway');
  await page.getByRole('button', { name: t('incidents', 'form.save') }).click();
  await expectToast(page, t('incidents', 'toast.created'));
  await expect(page.getByText(TITLE)).toBeVisible();

  const admin = await pageAs(browser, ACCOUNTS.admin.storage);
  await admin.goto('/incidents');
  await admin.getByText(TITLE).click();
  await admin.getByRole('button', { name: t('incidents', 'status.in_progress') }).click();
  await expectToast(admin, t('incidents', 'toast.status'));
  await admin.getByPlaceholder(t('incidents', 'comments.placeholder')).fill(COMMENT);
  await admin.getByRole('button', { name: t('incidents', 'comments.send') }).click();
  await expectToast(admin, t('incidents', 'toast.commented'));
  await admin.context().close();

  await page.reload();
  await page.getByText(TITLE).click();
  await expect(page.getByText(t('incidents', 'status.in_progress')).first()).toBeVisible();
  await expect(page.getByText(COMMENT)).toBeVisible();
});

test('a resident does not see the status buttons of the administration (RNF03)', async ({
  page,
}) => {
  const admin = await apiAs('admin');
  const created = await jsonOf<{ id: number }>(
    await (
      await apiAs('resident')
    ).post('incident/create', {
      data: { title: `${TITLE} b`, description: 'Permissions check', priority: 'low' },
    })
  );
  await page.goto('/incidents');
  await page.getByText(`${TITLE} b`).click();
  await expect(page.getByText(t('incidents', 'moveTo'))).toHaveCount(0);
  await admin.post(`incident/${created.id}/status`, { data: { status: 'closed' } });
  await admin.delete(`incident/${created.id}`);
  await admin.dispose();
});
