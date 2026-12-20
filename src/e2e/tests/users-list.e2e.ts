// Libraries
import { expect, test } from '@playwright/test';
import type { Page, Response } from '@playwright/test';

// Config
import { ACCOUNTS } from '../support/config';
import { TEXTS } from '../support/texts';

test.use({ storageState: ACCOUNTS.admin.storage });

// A seeded user's email (the box searches name or email), so the term holds no Spanish word.
const SEARCH_TERM = 'usuario.ejemplo7@example.com';

interface UsersPage {
  items: { name: string; email: string }[];
  total: number;
  page: number;
  limit: number;
}

const isListUsers = (response: Response, param: string): boolean =>
  response.url().includes('/user/list-users') && response.url().includes(param);

// The page shows exactly what the API returned for the query it sent.
async function expectTableToShow(page: Page, body: UsersPage): Promise<void> {
  for (const user of body.items)
    await expect(page.getByText(user.name, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(body.items.length + 1);
}

test('pages and searches the users list on the server (AC6)', async ({ page }) => {
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: TEXTS.usersList.title })).toBeVisible();

  const [pageTwo] = await Promise.all([
    page.waitForResponse((response) => isListUsers(response, 'page=2')),
    page.getByTitle('2', { exact: true }).click(),
  ]);
  const secondPage = (await pageTwo.json()) as UsersPage;
  expect(secondPage.page).toBe(2);
  await expectTableToShow(page, secondPage);

  const [searched] = await Promise.all([
    page.waitForResponse((response) => isListUsers(response, 'search=')),
    page.getByPlaceholder(TEXTS.usersList.searchPlaceholder).fill(SEARCH_TERM),
  ]);
  const searchResult = (await searched.json()) as UsersPage;
  expect(searchResult.page).toBe(1);
  expect(searchResult.total).toBeGreaterThan(0);
  await expectTableToShow(page, searchResult);
});
