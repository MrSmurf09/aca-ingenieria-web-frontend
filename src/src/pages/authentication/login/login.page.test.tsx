// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JsonBodyType } from 'msw';
import { Route, Routes } from 'react-router-dom';

import { env } from '@shared/lib/core/env';
import { LocalStorageConst } from '@shared/lib/core/constants/infrastructure/local-storage.const';
import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import texts from '@shared/translations/locales/es/authentication.json';
import { LoginPage } from './login.page';

const mfa = texts.login.mfa;
const API = `${env.apiUrl}${env.api}`;
const SESSION = { token: 'access-1', refreshToken: 'refresh-1' };
const CHALLENGE = { mfaRequired: true, challengeToken: 'opaque-challenge', expiresInSeconds: 300 };
const PASSWORD = 'Password2026*'; // pragma: allowlist secret

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  apiServer.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => apiServer.close());

const renderLogin = () =>
  renderPage(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/home" element={<p>home screen</p>} />
      <Route path="/password-change-required" element={<p>change password screen</p>} />
    </Routes>,
    '/login'
  );

const useSignInHandlers = (loginAnswer: JsonBodyType) =>
  apiServer.use(
    http.post(`${API}/authentication/login`, () => HttpResponse.json(loginAnswer)),
    http.get(`${API}/workspace/get-tree`, () => HttpResponse.json([]))
  );

const fillCredentials = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(await screen.findByLabelText(texts.login.emailLabel), 'ada@example.com');
  await user.type(screen.getByPlaceholderText(texts.login.passwordPlaceholder), PASSWORD);
  await user.click(screen.getByRole('button', { name: texts.login.submitButton }));
};

describe('LoginPage', () => {
  it('has no axe violations (AC7)', async () => {
    const { container } = await renderLogin();
    await screen.findAllByRole('button');

    expect(await accessibilityViolations(container)).toEqual([]);
  });

  it('offers no social sign-in while no provider is wired (AC9)', async () => {
    await renderLogin();
    await screen.findAllByRole('button');

    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('keeps the login exactly as before when the account has no second factor (AC4)', async () => {
    useSignInHandlers(SESSION);
    await renderLogin();

    await fillCredentials(userEvent.setup());

    expect(await screen.findByText('home screen')).toBeInTheDocument();
    expect(window.localStorage.getItem(LocalStorageConst.TOKEN_SESSION)).toBe(
      JSON.stringify(SESSION.token)
    );
  });

  it('sends an account that must change its password to that screen (AC4)', async () => {
    useSignInHandlers({ ...SESSION, mustChangePassword: true });
    await renderLogin();

    await fillCredentials(userEvent.setup());

    expect(await screen.findByText('change password screen')).toBeInTheDocument();
  });

  describe('second-factor step', () => {
    it('shows the code step and starts no session until the code is valid (AC1)', async () => {
      useSignInHandlers(CHALLENGE);
      await renderLogin();

      await fillCredentials(userEvent.setup());

      expect(await screen.findByLabelText(mfa.appCodeLabel)).toHaveFocus();
      expect(
        screen.queryByPlaceholderText(texts.login.passwordPlaceholder)
      ).not.toBeInTheDocument();
      expect(window.localStorage.getItem(LocalStorageConst.TOKEN_SESSION)).toBeNull();
      expect(window.localStorage.getItem(LocalStorageConst.REFRESH_TOKEN)).toBeNull();
      expect(JSON.stringify({ ...window.localStorage })).not.toContain(CHALLENGE.challengeToken);
    });

    it('starts the session after a valid code and continues like a normal login (AC1)', async () => {
      useSignInHandlers(CHALLENGE);
      apiServer.use(http.post(`${API}/authentication/mfa`, () => HttpResponse.json(SESSION)));
      await renderLogin();
      const user = userEvent.setup();

      await fillCredentials(user);
      await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

      expect(await screen.findByText('home screen')).toBeInTheDocument();
      expect(window.localStorage.getItem(LocalStorageConst.TOKEN_SESSION)).toBe(
        JSON.stringify(SESSION.token)
      );
    });

    it('keeps the step open on a wrong code (AC1)', async () => {
      useSignInHandlers(CHALLENGE);
      apiServer.use(http.post(`${API}/authentication/mfa`, () => HttpResponse.json(false)));
      await renderLogin();
      const user = userEvent.setup();

      await fillCredentials(user);
      await user.type(await screen.findByLabelText(mfa.appCodeLabel), '000000');

      expect(await screen.findByRole('alert')).toHaveTextContent(mfa.invalidCodeError);
      expect(screen.getByLabelText(mfa.appCodeLabel)).toBeInTheDocument();
      expect(window.localStorage.getItem(LocalStorageConst.TOKEN_SESSION)).toBeNull();
    });

    it('returns to the credentials with an expiry message when the challenge is gone (AC3)', async () => {
      useSignInHandlers(CHALLENGE);
      apiServer.use(
        http.post(`${API}/authentication/mfa`, () =>
          HttpResponse.json({ message: 'Expired', errorCode: 'AUTH-005' }, { status: 401 })
        )
      );
      await renderLogin();
      const user = userEvent.setup();

      await fillCredentials(user);
      await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

      expect(await screen.findByRole('alert')).toHaveTextContent(mfa.expiredError);
      expect(screen.getByPlaceholderText(texts.login.passwordPlaceholder)).toHaveValue('');
      expect(screen.queryByLabelText(mfa.appCodeLabel)).not.toBeInTheDocument();
    });

    it('goes back to the credentials with the password cleared', async () => {
      useSignInHandlers(CHALLENGE);
      await renderLogin();
      const user = userEvent.setup();

      await fillCredentials(user);
      await user.click(await screen.findByRole('button', { name: mfa.backButton }));

      const password = await screen.findByPlaceholderText(texts.login.passwordPlaceholder);
      expect(password).toHaveValue('');
      expect(screen.getByLabelText(texts.login.emailLabel)).toHaveValue('ada@example.com');
      expect(screen.queryByLabelText(mfa.appCodeLabel)).not.toBeInTheDocument();
    });

    it('has no axe violations on the code step', async () => {
      useSignInHandlers(CHALLENGE);
      const { container } = await renderLogin();

      await fillCredentials(userEvent.setup());
      await screen.findByLabelText(mfa.appCodeLabel);

      await waitFor(async () => expect(await accessibilityViolations(container)).toEqual([]));
    });
  });
});
