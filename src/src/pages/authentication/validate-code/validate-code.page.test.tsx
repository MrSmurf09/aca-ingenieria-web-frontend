// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';

import { env } from '@shared/lib/core/env';
import { LocalStorageConst } from '@shared/lib/core/constants/infrastructure/local-storage.const';
import { apiServer } from '../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../test/render-page';
import texts from '@shared/translations/locales/es/authentication.json';
import { ValidateCodePage } from './validate-code.page';

const mfa = texts.login.mfa;
const API = `${env.apiUrl}${env.api}`;
const RECOVERY_SESSION = { token: 'otp-token', refreshToken: 'otp-refresh' }; // pragma: allowlist secret
const CHALLENGE = { mfaRequired: true, challengeToken: 'opaque-challenge', expiresInSeconds: 300 };

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => {
  window.localStorage.setItem(LocalStorageConst.CREDENTIAL, JSON.stringify('credential-1'));
});
afterEach(() => {
  apiServer.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => apiServer.close());

const renderValidateCode = () =>
  renderPage(
    <Routes>
      <Route path="/validateCode" element={<ValidateCodePage />} />
      <Route path="/newPassword" element={<p>new password screen</p>} />
      <Route path="/passwordRecovery" element={<p>recovery screen</p>} />
    </Routes>,
    '/validateCode'
  );

const typeEmailCode = async (user: ReturnType<typeof userEvent.setup>) => {
  const [first] = await screen.findAllByRole('textbox');
  await user.type(first as HTMLElement, '123456');
};

describe('ValidateCodePage', () => {
  it('has no axe violations', async () => {
    const { container } = await renderValidateCode();
    await screen.findAllByRole('textbox');

    expect(await accessibilityViolations(container)).toEqual([]);
  });

  it('continues to the new password with a plain recovery session', async () => {
    apiServer.use(
      http.post(`${API}/authentication/verification-code`, () =>
        HttpResponse.json(RECOVERY_SESSION)
      )
    );
    await renderValidateCode();

    await typeEmailCode(userEvent.setup());

    expect(await screen.findByText('new password screen')).toBeInTheDocument();
  });

  it('keeps the new ticket when the code is sent again (each request issues one)', async () => {
    apiServer.use(
      http.post(`${API}/authentication/validate-email`, () =>
        HttpResponse.json({ credential: 'credential-2' })
      )
    );
    window.localStorage.setItem(LocalStorageConst.EMAIL, JSON.stringify('user@example.com'));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await renderValidateCode();
      // The countdown renews its interval after every tick, so it needs a render between one second and the next.
      for (let second = 0; second < 61; second += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(1000);
        });
      }

      const resend = await screen.findByRole('button', { name: texts.validateCode.resendButton });
      await vi.waitFor(() => expect(resend).toBeEnabled());
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(resend);

      await vi.waitFor(() =>
        expect(window.localStorage.getItem(LocalStorageConst.CREDENTIAL)).toContain('credential-2')
      );
    } finally {
      vi.useRealTimers();
    }
  });

  describe('account with a second factor (AC5)', () => {
    beforeEach(() => {
      apiServer.use(
        http.post(`${API}/authentication/verification-code`, () => HttpResponse.json(CHALLENGE))
      );
    });

    it('asks for the second factor after the email code, then continues to the new password', async () => {
      apiServer.use(
        http.post(`${API}/authentication/mfa`, () => HttpResponse.json(RECOVERY_SESSION))
      );
      await renderValidateCode();
      const user = userEvent.setup();

      await typeEmailCode(user);
      await user.type(await screen.findByLabelText(mfa.appCodeLabel), '654321');

      expect(await screen.findByText('new password screen')).toBeInTheDocument();
      // The recovery session only authorizes the password reset: it must not start a login.
      expect(window.localStorage.getItem(LocalStorageConst.TOKEN_SESSION)).toBeNull();
      expect(window.localStorage.getItem(LocalStorageConst.REFRESH_TOKEN)).toBeNull();
    });

    it('has no axe violations on the second-factor step', async () => {
      const { container } = await renderValidateCode();

      await typeEmailCode(userEvent.setup());
      await screen.findByLabelText(mfa.appCodeLabel);

      expect(await accessibilityViolations(container)).toEqual([]);
    });

    it('goes back to the email code from the second factor', async () => {
      await renderValidateCode();
      const user = userEvent.setup();

      await typeEmailCode(user);
      await user.click(await screen.findByRole('button', { name: mfa.backButton }));

      expect(await screen.findAllByRole('textbox')).toHaveLength(6);
      expect(screen.queryByLabelText(mfa.appCodeLabel)).not.toBeInTheDocument();
    });

    it('restarts the recovery when the challenge expired', async () => {
      apiServer.use(
        http.post(`${API}/authentication/mfa`, () =>
          HttpResponse.json({ message: 'Expired', errorCode: 'AUTH-005' }, { status: 401 })
        )
      );
      await renderValidateCode();
      const user = userEvent.setup();

      await typeEmailCode(user);
      await user.type(await screen.findByLabelText(mfa.appCodeLabel), '654321');

      expect(await screen.findByText('recovery screen')).toBeInTheDocument();
    });
  });
});
