// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { env } from '@shared/lib/core/env';
import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { apiServer } from '../../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../../test/render-page';
import texts from '@shared/translations/locales/es/authentication.json';
import { MfaChallengeComponent } from './mfa-challenge.component';

const mfa = texts.login.mfa;
const MFA_URL = `${env.apiUrl}${env.api}/authentication/mfa`;
const CHALLENGE = 'opaque-challenge-token';
const SESSION = { token: 'access-1', refreshToken: 'refresh-1' };

beforeAll(async () => {
  apiServer.listen({ onUnhandledFrame: 'error' });
  await i18nReady;
  await i18n.changeLanguage('es');
  await loadLocales('es');
});
afterEach(() => {
  apiServer.resetHandlers();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterAll(() => apiServer.close());

const renderChallenge = async (
  props: Partial<Parameters<typeof MfaChallengeComponent>[0]> = {}
) => {
  const handlers = { onVerified: vi.fn(), onExpired: vi.fn(), onBack: vi.fn() };
  const view = await renderPage(
    <MfaChallengeComponent challengeToken={CHALLENGE} {...handlers} {...props} />
  );
  return { ...view, ...handlers };
};

const captureRequests = (answer: () => Response) => {
  const bodies: unknown[] = [];
  apiServer.use(
    http.post(MFA_URL, async ({ request }) => {
      bodies.push(await request.json());
      return answer();
    })
  );
  return bodies;
};

describe('MfaChallengeComponent', () => {
  it('opens on the app code step with the field focused (AC1)', async () => {
    await renderChallenge();

    const field = await screen.findByLabelText(mfa.appCodeLabel);
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute('autocomplete', 'one-time-code');
    expect(screen.getByRole('button', { name: mfa.useRecovery })).toBeInTheDocument();
  });

  it('submits by itself on the sixth digit, keeping digits only, and reports the session (AC1)', async () => {
    const bodies = captureRequests(() => HttpResponse.json(SESSION));
    const { onVerified } = await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '12a3 456');

    await waitFor(() => expect(onVerified).toHaveBeenCalledWith(SESSION));
    expect(bodies).toEqual([{ challengeToken: CHALLENGE, code: '123456' }]);
  });

  it('keeps the challenge out of storage (AC3)', async () => {
    captureRequests(() => HttpResponse.json(SESSION));
    const { onVerified } = await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

    await waitFor(() => expect(onVerified).toHaveBeenCalled());
    expect(JSON.stringify({ ...window.localStorage })).not.toContain(CHALLENGE);
    expect(JSON.stringify({ ...window.sessionStorage })).not.toContain(CHALLENGE);
    expect(window.location.href).not.toContain(CHALLENGE);
  });

  it('does not store the session when told not to (the password recovery)', async () => {
    captureRequests(() => HttpResponse.json(SESSION));
    const { onVerified } = await renderChallenge({ persistSession: false });
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

    await waitFor(() => expect(onVerified).toHaveBeenCalledWith(SESSION));
    expect(window.localStorage.length).toBe(0);
  });

  it('switches to a recovery code, which is sent with the button and not by itself (AC2)', async () => {
    const bodies = captureRequests(() => HttpResponse.json(SESSION));
    const { onVerified } = await renderChallenge();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: mfa.useRecovery }));
    const field = await screen.findByLabelText(mfa.recoveryCodeLabel);
    expect(field).toHaveFocus();
    expect(screen.queryByLabelText(mfa.appCodeLabel)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: mfa.useApp })).toBeInTheDocument();

    await user.type(field, 'abcde-abcde');
    expect(field).toHaveValue('ABCDE-ABCDE');
    expect(bodies).toEqual([]);

    await user.click(screen.getByRole('button', { name: mfa.submitButton }));

    await waitFor(() => expect(onVerified).toHaveBeenCalledWith(SESSION));
    expect(bodies).toEqual([{ challengeToken: CHALLENGE, code: 'ABCDE-ABCDE' }]);
  });

  it('goes back to the app code from the recovery code with an empty field', async () => {
    await renderChallenge();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: mfa.useRecovery }));
    await user.type(await screen.findByLabelText(mfa.recoveryCodeLabel), 'ABCDE');
    await user.click(screen.getByRole('button', { name: mfa.useApp }));

    expect(await screen.findByLabelText(mfa.appCodeLabel)).toHaveValue('');
  });

  it('says the code is wrong, clears it and keeps the focus on the field (AC1)', async () => {
    captureRequests(() => HttpResponse.json(false));
    const { onVerified, onExpired } = await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '000000');

    expect(await screen.findByRole('alert')).toHaveTextContent(mfa.invalidCodeError);
    const field = screen.getByLabelText(mfa.appCodeLabel);
    expect(field).toHaveValue('');
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(onVerified).not.toHaveBeenCalled();
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('hands over to the login when the challenge expired (AC3)', async () => {
    captureRequests(() =>
      HttpResponse.json({ message: 'Expired', errorCode: 'AUTH-005' }, { status: 401 })
    );
    const { onExpired, onVerified } = await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

    await waitFor(() => expect(onExpired).toHaveBeenCalledTimes(1));
    expect(onVerified).not.toHaveBeenCalled();
  });

  it('shows a translated message for the throttle and the lockout (429)', async () => {
    captureRequests(() =>
      HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
    );
    await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

    expect(await screen.findByRole('alert')).toHaveTextContent(mfa.tooManyAttempts);
  });

  it('shows the generic message for any other failure', async () => {
    captureRequests(() => HttpResponse.json({ message: 'boom' }, { status: 500 }));
    await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123456');

    expect(await screen.findByRole('alert')).toHaveTextContent(mfa.genericError);
  });

  it('does not send an incomplete app code from the button', async () => {
    const bodies = captureRequests(() => HttpResponse.json(SESSION));
    await renderChallenge();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(mfa.appCodeLabel), '123');

    expect(screen.getByRole('button', { name: mfa.submitButton })).toBeDisabled();
    expect(bodies).toEqual([]);
  });

  it('goes back to the credentials', async () => {
    const { onBack } = await renderChallenge();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: mfa.backButton }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('has no axe violations on either step', async () => {
    const { container } = await renderChallenge();
    await screen.findByLabelText(mfa.appCodeLabel);
    expect(await accessibilityViolations(container)).toEqual([]);

    await userEvent.setup().click(screen.getByRole('button', { name: mfa.useRecovery }));
    await screen.findByLabelText(mfa.recoveryCodeLabel);
    expect(await accessibilityViolations(container)).toEqual([]);
  });
});
