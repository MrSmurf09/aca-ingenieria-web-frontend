// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import texts from '@shared/translations/locales/es/two-step-verification.json';
import { ProfileSettingPage } from './profile-setting.page';

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('ProfileSettingPage accessibility (AC7)', () => {
  it('has no axe violations', async () => {
    const { container } = await renderPage(
      <Routes>
        <Route path="/settings/profile" element={<ProfileSettingPage />} />
      </Routes>,
      '/settings/profile'
    );
    await screen.findAllByText('ada@example.com');
    // The two-step verification card is part of the page: axe looks at it loaded, not at its skeleton.
    await screen.findByRole('heading', { name: texts.section.title });

    expect(await accessibilityViolations(container)).toEqual([]);
  });
});
