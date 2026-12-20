// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import { CatalogPage } from './catalog.page';

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

// Each tab renders different content, so each one is checked.
const TABS = [
  { tab: 'roles', loaded: 'Administrator' },
  { tab: 'permissions', loaded: 'Users' },
  { tab: 'workspaces', loaded: 'Administration' },
  { tab: 'actions', loaded: 'View' },
] as const;

describe('CatalogPage accessibility (AC7)', () => {
  it.each(TABS)('has no axe violations in the $tab tab', async ({ tab, loaded }) => {
    const { container } = await renderPage(
      <Routes>
        <Route path="/admin/catalog" element={<CatalogPage />} />
      </Routes>,
      `/admin/catalog?tab=${tab}`
    );
    await screen.findAllByText(loaded);

    expect(await accessibilityViolations(container)).toEqual([]);
  });
});
