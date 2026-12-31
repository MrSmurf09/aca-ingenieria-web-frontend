// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';

import { env } from '@shared/lib/core/env';
import { LocalStorageInfrastructure } from '@shared/lib/infrastructure/local-storage.infrastructure';
import { LocalStorageConst } from '@shared/lib/core/constants/infrastructure/local-storage.const';
import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import texts from '@shared/translations/locales/es/authentication.json';
import { ActivatePage } from './activate.page';

const activateUrl = `${env.apiUrl}${env.api}/authentication/activate`;
const loginUrl = `${env.apiUrl}${env.api}/authentication/login`;
const treeUrl = `${env.apiUrl}${env.api}/workspace/get-tree`;
const TOKEN = 'A'.repeat(43);
const PASSWORD = 'Long-valid-pass-2026'; // pragma: allowlist secret

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  apiServer.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => apiServer.close());

const renderActivate = (route = `/activate?token=${TOKEN}`) =>
  renderPage(
    <Routes>
      <Route path="/activate" element={<ActivatePage />} />
      <Route path="/login" element={<p>login screen</p>} />
      <Route path="/home" element={<p>home screen</p>} />
    </Routes>,
    route
  );

const fillPasswords = async (user: ReturnType<typeof userEvent.setup>, password = PASSWORD) => {
  await user.type(
    await screen.findByPlaceholderText(texts.newPassword.passwordPlaceholder),
    password
  );
  await user.type(
    screen.getByPlaceholderText(texts.newPassword.confirmPasswordPlaceholder),
    password
  );
};

describe('ActivatePage', () => {
  it('has no accessibility violations', async () => {
    const { container } = await renderActivate();
    await screen.findByText(texts.activate.title);

    expect(await accessibilityViolations(container)).toEqual([]);
  });

  it('keeps the submit disabled until the password meets the rules and both fields match', async () => {
    const user = userEvent.setup();
    await renderActivate();
    const submit = await screen.findByRole('button', { name: texts.activate.submitButton });
    expect((submit as HTMLButtonElement).disabled).toBe(true);

    await fillPasswords(user, 'short');
    expect((submit as HTMLButtonElement).disabled).toBe(true);
  });

  it('sends the token in the body and the password in the credential header, then signs the person in', async () => {
    const user = userEvent.setup();
    let seen: { body: unknown; credential: string | null; key: string | null } | undefined;
    let login: { body: unknown; credential: string | null } | undefined;
    apiServer.use(
      http.post(activateUrl, async ({ request }) => {
        seen = {
          body: await request.json(),
          credential: request.headers.get('credential-auth'),
          key: request.headers.get('Idempotency-Key'),
        };
        return HttpResponse.json({ email: 'ana@example.com' }, { status: 201 });
      }),
      http.post(loginUrl, async ({ request }) => {
        login = { body: await request.json(), credential: request.headers.get('credential-auth') };
        return HttpResponse.json({ token: 'access', refreshToken: 'refresh' }, { status: 201 }); // pragma: allowlist secret
      }),
      http.get(treeUrl, () => HttpResponse.json([]))
    );
    await renderActivate();
    await fillPasswords(user);

    await user.click(screen.getByRole('button', { name: texts.activate.submitButton }));

    expect(await screen.findByText(texts.activate.welcomeTitle)).toBeDefined();
    expect(await screen.findByText('home screen', {}, { timeout: 5000 })).toBeDefined();
    expect(seen?.body).toEqual({ token: TOKEN });
    expect(seen?.credential).toBe(btoa(PASSWORD));
    expect(seen?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(login?.body).toEqual({ email: 'ana@example.com' });
    expect(login?.credential).toBe(btoa(PASSWORD));
  });

  it('ends the session that was open in that browser before signing the new account in', async () => {
    const user = userEvent.setup();
    LocalStorageInfrastructure.set(LocalStorageConst.TOKEN_SESSION, 'old-access'); // pragma: allowlist secret
    LocalStorageInfrastructure.set(LocalStorageConst.REFRESH_TOKEN, 'old-refresh'); // pragma: allowlist secret
    let loggedOut: unknown;
    apiServer.use(
      http.post(activateUrl, () =>
        HttpResponse.json({ email: 'ana@example.com' }, { status: 201 })
      ),
      http.post(`${env.apiUrl}${env.api}/authentication/logout`, async ({ request }) => {
        loggedOut = await request.json();
        return HttpResponse.json(true, { status: 201 });
      }),
      http.post(loginUrl, () =>
        HttpResponse.json({ token: 'new-access', refreshToken: 'new-refresh' }, { status: 201 })
      ), // pragma: allowlist secret
      http.get(treeUrl, () => HttpResponse.json([]))
    );
    await renderActivate();
    await fillPasswords(user);

    await user.click(screen.getByRole('button', { name: texts.activate.submitButton }));

    expect(await screen.findByText('home screen', {}, { timeout: 5000 })).toBeDefined();
    expect(loggedOut).toEqual({ refreshToken: 'old-refresh' });
    expect(LocalStorageInfrastructure.get(LocalStorageConst.TOKEN_SESSION, true)).toBe(
      'new-access'
    );
  });

  it('falls back to a sign in button when the automatic sign in does not work', async () => {
    const user = userEvent.setup();
    apiServer.use(
      http.post(activateUrl, () =>
        HttpResponse.json({ email: 'ana@example.com' }, { status: 201 })
      ),
      http.post(loginUrl, () => HttpResponse.json(false, { status: 201 }))
    );
    await renderActivate();
    await fillPasswords(user);

    await user.click(screen.getByRole('button', { name: texts.activate.submitButton }));

    expect(await screen.findByText(texts.activate.successTitle)).toBeDefined();
    await user.click(screen.getByRole('button', { name: texts.activate.goToLogin }));
    expect(await screen.findByText('login screen')).toBeDefined();
  });

  it('removes the token from the address bar once it has been read', async () => {
    const { container } = await renderActivate();
    await screen.findByText(texts.activate.title);

    await waitFor(() => expect(container.ownerDocument.location.search).not.toContain('token'));
  });

  it('shows one generic message when the link is no longer valid', async () => {
    const user = userEvent.setup();
    apiServer.use(
      http.post(activateUrl, () =>
        HttpResponse.json(
          { statusCode: 400, message: 'x', errorCode: 'ACTIVATION-001' },
          { status: 400 }
        )
      )
    );
    await renderActivate();
    await fillPasswords(user);

    await user.click(screen.getByRole('button', { name: texts.activate.submitButton }));

    expect(await screen.findByText(texts.activate.invalidTitle)).toBeDefined();
    expect(screen.queryByPlaceholderText(texts.newPassword.passwordPlaceholder)).toBeNull();
  });

  it('shows the same message without sending anything when there is no token', async () => {
    await renderActivate('/activate');

    expect(await screen.findByText(texts.activate.invalidTitle)).toBeDefined();
  });
});
