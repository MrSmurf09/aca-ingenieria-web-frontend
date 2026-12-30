// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';

import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import texts from '@shared/translations/locales/es/user-administration.json';
import { UsersListPage } from './users-list.page';

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

describe('UsersListPage accessibility (AC7)', () => {
  it('has no axe violations', async () => {
    const { container } = await renderPage(
      <Routes>
        <Route path="/admin/users" element={<UsersListPage />} />
      </Routes>,
      '/admin/users'
    );
    await screen.findAllByText('Ada Lovelace');

    expect(await accessibilityViolations(container)).toEqual([]);
  });
});

describe('UsersListPage query in the URL', () => {
  it('asks for the page, search and role in the URL and keeps that page selected', async () => {
    let requested: URL | undefined;
    apiServer.use(
      http.get('*/user/list-users', ({ request }) => {
        requested = new URL(request.url);
        return HttpResponse.json({ items: [], total: 12, page: 2, limit: 10 });
      })
    );

    await renderPage(
      <Routes>
        <Route path="/admin/users" element={<UsersListPage />} />
      </Routes>,
      '/admin/users?page=2&q=ada&role=admin'
    );

    await waitFor(() => expect(requested).toBeDefined());
    expect(requested?.searchParams.get('page')).toBe('2');
    expect(requested?.searchParams.get('search')).toBe('ada');
    expect(requested?.searchParams.getAll('roleKeys')).toEqual(['admin']);
  });
});

describe('UsersListPage pending accounts', () => {
  // The table (not the cards) shows the status and the row actions without unfolding anything.
  beforeEach(() => {
    window.innerWidth = 1400;
  });

  const pendingUser = {
    id: 7,
    name: 'Linus Torvalds',
    nickName: 'linus',
    email: 'linus@example.com',
    isState: true,
    roleKey: 'member',
    avatarFileId: null,
    pendingActivation: true,
  };

  it('marks an account that was never activated and opens its invitation from the row', async () => {
    apiServer.use(
      http.get('*/user/list-users', () =>
        HttpResponse.json({ items: [pendingUser], total: 1, page: 1, limit: 10 })
      ),
      http.get('*/permissions-resolver/me', () =>
        HttpResponse.json({ permissionKeys: ['USERS_ADMINISTRATION.CREATE'] })
      )
    );
    await renderPage(
      <Routes>
        <Route path="/admin/users" element={<UsersListPage />} />
      </Routes>,
      '/admin/users'
    );

    expect((await screen.findAllByText(texts.invitation.pendingTag)).length).toBeGreaterThan(0);
    fireEvent.click(
      await screen.findByRole('button', {
        name: texts.invitation.action.replace('{{name}}', 'Linus Torvalds'),
      })
    );

    expect(
      await screen.findByText(
        texts.invitation.pendingText
          .replace('{{name}}', 'Linus Torvalds')
          .replace('{{email}}', 'linus@example.com')
      )
    ).toBeDefined();
  });

  it('offers no invitation for an account that is already active', async () => {
    await renderPage(
      <Routes>
        <Route path="/admin/users" element={<UsersListPage />} />
      </Routes>,
      '/admin/users'
    );
    await screen.findAllByText('Ada Lovelace');

    expect(screen.queryByText(texts.invitation.pendingTag)).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: texts.invitation.action.replace('{{name}}', 'Ada Lovelace'),
      })
    ).toBeNull();
  });
});
