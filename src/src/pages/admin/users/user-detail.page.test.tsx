// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import { UserDetailPage } from './user-detail.page';

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('UserDetailPage accessibility (AC7)', () => {
  it('has no axe violations', async () => {
    const { container } = await renderPage(
      <Routes>
        <Route path="/admin/users/:id" element={<UserDetailPage />} />
      </Routes>,
      '/admin/users/1'
    );
    await screen.findAllByText('Administrator');

    expect(await accessibilityViolations(container)).toEqual([]);
  });
});
