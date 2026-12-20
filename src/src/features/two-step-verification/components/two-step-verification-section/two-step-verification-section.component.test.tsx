// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JsonBodyType } from 'msw';

import { env } from '@shared/lib/core/env';
import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';
import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { apiServer } from '../../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../../test/render-page';
import { PASSWORD_REQUIRED_MESSAGE } from '../../lib/two-step-verification.messages.const';
import texts from '@shared/translations/locales/es/two-step-verification.json';
import { TwoStepVerificationSectionComponent } from './two-step-verification-section.component';

const API = `${env.apiUrl}${env.api}`;

// Test-only samples (not credentials), kept once for the secrets scanner's entropy check.
const SECRET = '2222222222222222'; // pragma: allowlist secret
const OTPAUTH_URI = 'otpauth://totp/Base:ada?secret=2222222222222222'; // pragma: allowlist secret
const PASSWORD = 'Password2026*'; // pragma: allowlist secret
const RECOVERY_CODES = Array.from(
  { length: 10 },
  (_, index) => `${index}${index}${index}${index}${index}-ABCDE`
);

interface BackendState {
  enabled: boolean;
  recoveryCodesRemaining: number;
  setupAnswer: JsonBodyType;
  confirmAnswer: JsonBodyType;
  requests: { path: string; key: string | null; credential: string | null; body: unknown }[];
}

let backend: BackendState;

const freshBackend = (): BackendState => ({
  enabled: false,
  recoveryCodesRemaining: 0,
  setupAnswer: { secret: SECRET, otpauthUri: OTPAUTH_URI },
  confirmAnswer: { recoveryCodes: RECOVERY_CODES },
  requests: [],
});

// A stateful stand-in for the five routes: confirming turns it on, disabling turns it off.
const installBackend = () => {
  const record = async (request: Request, path: string) => {
    const text = await request.text();
    backend.requests.push({
      path,
      key: request.headers.get('Idempotency-Key'),
      credential: request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER),
      body: text ? JSON.parse(text) : null,
    });
  };
  apiServer.use(
    http.get(`${API}/mfa/status`, () =>
      HttpResponse.json({
        enabled: backend.enabled,
        recoveryCodesRemaining: backend.recoveryCodesRemaining,
      })
    ),
    http.post(`${API}/mfa/setup`, async ({ request }) => {
      await record(request, 'setup');
      return HttpResponse.json(backend.setupAnswer);
    }),
    http.post(`${API}/mfa/confirm`, async ({ request }) => {
      await record(request, 'confirm');
      backend.enabled = true;
      backend.recoveryCodesRemaining = 10;
      return HttpResponse.json(backend.confirmAnswer);
    }),
    http.post(`${API}/mfa/disable`, async ({ request }) => {
      await record(request, 'disable');
      backend.enabled = false;
      return HttpResponse.json(true);
    }),
    http.post(`${API}/mfa/recovery-codes`, async ({ request }) => {
      await record(request, 'recovery-codes');
      return HttpResponse.json({ recoveryCodes: RECOVERY_CODES });
    })
  );
};

beforeAll(async () => {
  apiServer.listen({ onUnhandledFrame: 'error' });
  await i18nReady;
  await i18n.changeLanguage('es');
  await loadLocales('es');
});
beforeEach(() => {
  backend = freshBackend();
  installBackend();
});
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

const renderSection = async () => {
  const handlers = { onNotify: vi.fn(), onSessionEnded: vi.fn() };
  const view = await renderPage(<TwoStepVerificationSectionComponent {...handlers} />);
  return { ...view, ...handlers };
};

const renderWithUser = async () => ({ ...(await renderSection()), user: userEvent.setup() });

const dialog = () => screen.findByRole('dialog');

describe('TwoStepVerificationSectionComponent', () => {
  describe('status', () => {
    it('shows the section with the second factor off and a way to turn it on (AC6)', async () => {
      await renderSection();

      expect(await screen.findByRole('heading', { name: texts.section.title })).toBeInTheDocument();
      expect(screen.getByText(texts.section.statusDisabled)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: texts.section.enableButton })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: texts.section.disableButton })
      ).not.toBeInTheDocument();
    });

    it('shows how many recovery codes are left and the two actions when it is on', async () => {
      backend.enabled = true;
      backend.recoveryCodesRemaining = 1;
      await renderSection();

      expect(await screen.findByText(texts.section.statusEnabled)).toBeInTheDocument();
      expect(
        screen.getByText(texts.section.recoveryRemaining_one.replace('{{count}}', '1'))
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: texts.section.regenerateButton })
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: texts.section.disableButton })).toBeInTheDocument();
    });

    it('renders nothing at all when the backend has the feature off (AC8)', async () => {
      apiServer.use(
        http.get(`${API}/mfa/status`, () =>
          HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 })
        )
      );
      const { container } = await renderSection();

      await waitFor(() => expect(container).toBeEmptyDOMElement());
      expect(screen.queryByRole('heading', { name: texts.section.title })).not.toBeInTheDocument();
    });

    it('offers a retry when the status cannot be loaded', async () => {
      apiServer.use(
        http.get(`${API}/mfa/status`, () => HttpResponse.json({ message: 'boom' }, { status: 500 }))
      );
      await renderSection();

      expect(await screen.findByText(texts.section.loadError)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: texts.section.retryButton })).toBeInTheDocument();
    });

    it('has no axe violations (AC10)', async () => {
      const { container } = await renderSection();
      await screen.findByRole('heading', { name: texts.section.title });

      expect(await accessibilityViolations(container)).toEqual([]);
    });
  });

  describe('setup', () => {
    // Opens the modal on its password step: nothing has been sent yet.
    const openSetupDialog = async () => {
      const view = await renderWithUser();
      const { user } = view;
      await user.click(await screen.findByRole('button', { name: texts.section.enableButton }));
      return view;
    };

    const submitPassword = async (user: ReturnType<typeof userEvent.setup>, modal: HTMLElement) => {
      await user.type(await within(modal).findByLabelText(texts.setup.password.label), PASSWORD);
      await user.click(within(modal).getByRole('button', { name: texts.setup.password.submit }));
    };

    // Opens the modal and gets past the password step, so the QR is on screen (or on its way).
    const openSetup = async () => {
      const view = await openSetupDialog();
      await submitPassword(view.user, await dialog());
      return view;
    };

    describe('password step', () => {
      const setupRequests = () => backend.requests.filter((r) => r.path === 'setup');

      it('opens on the password step and sends nothing until it is submitted (AC1)', async () => {
        await openSetupDialog();
        const modal = await dialog();

        expect(await within(modal).findByLabelText(texts.setup.password.label)).toBeInTheDocument();
        expect(
          within(modal).getByText(
            texts.setup.step.replace('{{current}}', '1').replace('{{total}}', '4')
          )
        ).toBeInTheDocument();
        expect(
          within(modal).queryByRole('img', { name: texts.setup.qrLabel })
        ).not.toBeInTheDocument();
        // Give a stray request time to show up before asserting there is none.
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(setupRequests()).toEqual([]);
      });

      it('moves the focus to the password field when the step appears (AC9)', async () => {
        await openSetupDialog();
        const modal = await dialog();

        await waitFor(() =>
          expect(within(modal).getByLabelText(texts.setup.password.label)).toHaveFocus()
        );
      });

      it('calls nothing when it is cancelled on the password step (AC1)', async () => {
        const { user } = await openSetupDialog();
        const modal = await dialog();

        await user.click(await within(modal).findByRole('button', { name: texts.setup.cancel }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(setupRequests()).toEqual([]);
      });

      it('does not send anything while the password is empty', async () => {
        const { user } = await openSetupDialog();
        const modal = await dialog();

        await user.click(
          await within(modal).findByRole('button', { name: texts.setup.password.submit })
        );

        expect(await within(modal).findByText(PASSWORD_REQUIRED_MESSAGE)).toBeInTheDocument();
        expect(setupRequests()).toEqual([]);
      });

      it('sends the password base64 in the credential header with one Idempotency-Key and no body (AC2)', async () => {
        await openSetup();
        await within(await dialog()).findByRole('img', { name: texts.setup.qrLabel });

        expect(setupRequests()).toHaveLength(1);
        expect(setupRequests()[0]).toMatchObject({
          credential: btoa(PASSWORD),
          body: null,
          key: expect.stringMatching(/^[0-9a-f-]{36}$/),
        });
      });

      it('empties the password field after a failed submit and keeps the step (AC3, AC5)', async () => {
        apiServer.use(
          http.post(`${API}/mfa/setup`, () =>
            HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
          )
        );
        const { user } = await openSetupDialog();
        const modal = await dialog();

        await submitPassword(user, modal);

        expect(await within(modal).findByRole('alert')).toHaveTextContent(
          texts.errors.invalidPasswordOrCode
        );
        expect(within(modal).getByLabelText(texts.setup.password.label)).toHaveValue('');
        expect(
          within(modal).queryByRole('img', { name: texts.setup.qrLabel })
        ).not.toBeInTheDocument();
      });

      it('reuses the Idempotency-Key for the corrected retry (AC3)', async () => {
        let attempts = 0;
        apiServer.use(
          http.post(`${API}/mfa/setup`, ({ request }) => {
            backend.requests.push({
              path: 'setup',
              key: request.headers.get('Idempotency-Key'),
              credential: request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER),
              body: null,
            });
            attempts += 1;
            return attempts === 1
              ? HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
              : HttpResponse.json({ secret: SECRET, otpauthUri: OTPAUTH_URI });
          })
        );
        const { user } = await openSetupDialog();
        const modal = await dialog();

        await submitPassword(user, modal);
        await within(modal).findByRole('alert');
        await user.type(within(modal).getByLabelText(texts.setup.password.label), PASSWORD);
        await user.click(
          within(modal).getByRole('button', { name: new RegExp(texts.setup.password.submit) })
        );

        expect(
          await within(modal).findByRole('img', { name: texts.setup.qrLabel })
        ).toBeInTheDocument();
        const keys = setupRequests().map((r) => r.key);
        expect(keys).toHaveLength(2);
        expect(keys[1]).toBe(keys[0]);
      });

      it('shows the throttle / lockout message on a 429 (AC4)', async () => {
        apiServer.use(
          http.post(`${API}/mfa/setup`, () =>
            HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
          )
        );
        const { user } = await openSetupDialog();
        const modal = await dialog();

        await submitPassword(user, modal);

        expect(await within(modal).findByRole('alert')).toHaveTextContent(
          texts.errors.tooManyAttempts
        );
        expect(within(modal).getByLabelText(texts.setup.password.label)).toHaveValue('');
      });

      it('never writes the password to localStorage or sessionStorage (AC5)', async () => {
        const local = vi.spyOn(Storage.prototype, 'setItem');
        const { user } = await openSetupDialog();
        const modal = await dialog();

        await submitPassword(user, modal);
        await within(modal).findByRole('img', { name: texts.setup.qrLabel });

        for (const call of local.mock.calls) {
          expect(JSON.stringify(call)).not.toContain(PASSWORD);
        }
        local.mockRestore();
      });

      it('has no axe violations on the password step (AC10)', async () => {
        await openSetupDialog();
        await within(await dialog()).findByLabelText(texts.setup.password.label);

        expect(await accessibilityViolations(document.body)).toEqual([]);
      });
    });

    it('shows the QR and, always, the text key in groups of four (AC6)', async () => {
      await openSetup();

      const modal = await dialog();
      expect(
        await within(modal).findByRole('img', { name: texts.setup.qrLabel })
      ).toBeInTheDocument();
      expect(within(modal).getByText('2222 2222 2222 2222')).toBeInTheDocument();
      expect(within(modal).getByRole('link', { name: texts.setup.openLink })).toHaveAttribute(
        'href',
        OTPAUTH_URI
      );
    });

    it('starts the setup once with an Idempotency-Key (AC2)', async () => {
      await openSetup();
      await within(await dialog()).findByRole('img', { name: texts.setup.qrLabel });

      const setups = backend.requests.filter((request) => request.path === 'setup');
      expect(setups).toHaveLength(1);
      expect(setups[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('copies the key without the spaces', async () => {
      const { user } = await openSetup();
      const modal = await dialog();

      await user.click(await within(modal).findByRole('button', { name: texts.setup.copyKey }));

      expect(await navigator.clipboard.readText()).toBe(SECRET);
      expect(await within(modal).findByRole('status')).toHaveTextContent(texts.setup.copied);
    });

    it('confirms with a code, then shows the recovery codes once (AC6)', async () => {
      const { user } = await openSetup();
      const modal = await dialog();

      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));

      expect(await within(modal).findByText(texts.codes.title)).toBeInTheDocument();
      for (const code of RECOVERY_CODES) {
        expect(within(modal).getByText(code)).toBeInTheDocument();
      }
      const confirm = backend.requests.find((request) => request.path === 'confirm');
      expect(confirm?.body).toEqual({ code: '123456' });
      // Its own key: the backend answers 422 when a key already used by the setup comes back with another request.
      const setupKey = backend.requests.find((r) => r.path === 'setup')?.key;
      expect(confirm?.key).toBeTruthy();
      expect(confirm?.key).not.toBe(setupKey);
    });

    it('says the code is wrong and stays on the step', async () => {
      const { user } = await openSetup();
      const modal = await dialog();
      apiServer.use(
        http.post(`${API}/mfa/confirm`, () =>
          HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
        )
      );

      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '000000');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));

      expect(await within(modal).findByRole('alert')).toHaveTextContent(texts.errors.invalidCode);
      expect(within(modal).getByLabelText(texts.setup.codeLabel)).toBeInTheDocument();
    });

    it('lets the user go back from the code step to the QR', async () => {
      const { user } = await openSetup();
      const modal = await dialog();

      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.click(await within(modal).findByRole('button', { name: texts.setup.back }));

      expect(
        await within(modal).findByRole('img', { name: texts.setup.qrLabel })
      ).toBeInTheDocument();
    });

    it('cannot be closed from the codes step until the user says they saved them (AC6)', async () => {
      const { user } = await openSetup();
      const modal = await dialog();
      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));
      await within(modal).findByText(texts.codes.title);

      const done = within(modal).getByRole('button', { name: texts.codes.done });
      expect(done).toBeDisabled();
      expect(within(modal).queryByRole('button', { name: /close/i })).not.toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      await user.click(within(modal).getByRole('checkbox', { name: texts.codes.savedCheckbox }));
      expect(done).toBeEnabled();
    });

    it('drops the codes from memory when the modal is closed (AC6)', async () => {
      const { user } = await openSetup();
      const modal = await dialog();
      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));
      await within(modal).findByText(texts.codes.title);

      await user.click(within(modal).getByRole('checkbox', { name: texts.codes.savedCheckbox }));
      await user.click(within(modal).getByRole('button', { name: texts.codes.done }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.queryByText(RECOVERY_CODES[0] as string)).not.toBeInTheDocument();
      // The status is refreshed behind the modal: the section now says it is on.
      expect(await screen.findByText(texts.section.statusEnabled)).toBeInTheDocument();
    });

    it('copies the recovery codes, one per line', async () => {
      const { user } = await openSetup();
      const modal = await dialog();
      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));
      await within(modal).findByText(texts.codes.title);

      await user.click(within(modal).getByRole('button', { name: texts.codes.copyAll }));

      expect(await navigator.clipboard.readText()).toBe(RECOVERY_CODES.join('\n'));
    });

    it('downloads the recovery codes as a text file', async () => {
      const createObjectURL = vi.fn(() => 'blob:codes');
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const { user } = await openSetup();
      const modal = await dialog();
      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));
      await within(modal).findByText(texts.codes.title);

      await user.click(within(modal).getByRole('button', { name: texts.codes.download }));

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(click).toHaveBeenCalledTimes(1);
      click.mockRestore();
    });

    it('asks to start again when the answer is a replay with no secret (null secrets)', async () => {
      backend.setupAnswer = { secret: null, otpauthUri: null };
      const { user } = await openSetup();
      const modal = await dialog();

      expect(await within(modal).findByText(texts.setup.replayNotice)).toBeInTheDocument();
      expect(
        within(modal).queryByRole('img', { name: texts.setup.qrLabel })
      ).not.toBeInTheDocument();

      backend.setupAnswer = { secret: SECRET, otpauthUri: OTPAUTH_URI };
      await user.click(within(modal).getByRole('button', { name: texts.setup.startAgain }));
      // Back to the password step (AC6): the password was not kept, and nothing is sent until it is typed again.
      expect(await within(modal).findByLabelText(texts.setup.password.label)).toHaveValue('');
      expect(backend.requests.filter((r) => r.path === 'setup')).toHaveLength(1);
      await submitPassword(user, modal);

      expect(
        await within(modal).findByRole('img', { name: texts.setup.qrLabel })
      ).toBeInTheDocument();
      const keys = backend.requests.filter((r) => r.path === 'setup').map((r) => r.key);
      expect(keys).toHaveLength(2);
      // A replayed key would answer null again: starting again uses a new one.
      expect(keys[0]).not.toBe(keys[1]);
    });

    it('explains that the recovery codes cannot be shown again when confirm is a replay', async () => {
      backend.confirmAnswer = { recoveryCodes: null };
      const { user } = await openSetup();
      const modal = await dialog();

      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));

      expect(await within(modal).findByText(texts.codes.replayNotice)).toBeInTheDocument();
      expect(within(modal).getByRole('button', { name: texts.codes.done })).toBeEnabled();
    });

    it('shows the translated throttle message, not the backend text (AC7)', async () => {
      const { user } = await openSetup();
      const modal = await dialog();
      apiServer.use(
        http.post(`${API}/mfa/confirm`, () =>
          HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
        )
      );

      await user.click(await within(modal).findByRole('button', { name: texts.setup.next }));
      await user.type(await within(modal).findByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));

      expect(await within(modal).findByRole('alert')).toHaveTextContent(
        texts.errors.tooManyAttempts
      );
    });

    it('can be cancelled before the codes', async () => {
      const { user } = await openSetup();
      const modal = await dialog();

      await user.click(await within(modal).findByRole('button', { name: texts.setup.cancel }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('has no axe violations on any step (AC10)', async () => {
      const { user } = await openSetup();
      const modal = await dialog();
      await within(modal).findByRole('img', { name: texts.setup.qrLabel });
      expect(await accessibilityViolations(document.body)).toEqual([]);

      await user.click(within(modal).getByRole('button', { name: texts.setup.next }));
      await within(modal).findByLabelText(texts.setup.codeLabel);
      expect(await accessibilityViolations(document.body)).toEqual([]);

      await user.type(within(modal).getByLabelText(texts.setup.codeLabel), '123456');
      await user.click(within(modal).getByRole('button', { name: texts.setup.confirmButton }));
      await within(modal).findByText(texts.codes.title);
      expect(await accessibilityViolations(document.body)).toEqual([]);
    });
  });

  describe('disable and regenerate', () => {
    beforeEach(() => {
      backend.enabled = true;
      backend.recoveryCodesRemaining = 4;
    });

    const fillReauth = async (
      user: ReturnType<typeof userEvent.setup>,
      modal: HTMLElement,
      code = '123456'
    ) => {
      await user.type(
        await within(modal).findByLabelText(texts.passwordCode.passwordLabel),
        PASSWORD
      );
      await user.type(within(modal).getByLabelText(texts.passwordCode.codeLabel), code);
    };

    it('disables with the password and a code, then ends the session (AC7)', async () => {
      const { user, onNotify, onSessionEnded } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await fillReauth(user, modal);
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));

      await waitFor(() => expect(onSessionEnded).toHaveBeenCalledTimes(1));
      expect(onNotify).toHaveBeenCalledWith('success', texts.disable.success);
      const request = backend.requests.find((r) => r.path === 'disable');
      expect(request?.body).toEqual({ code: '123456' });
      expect(request?.credential).toBe(btoa(PASSWORD));
      expect(request?.key).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('accepts a recovery code in the same field and sends it as XXXXX-XXXXX', async () => {
      const { user } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await fillReauth(user, modal, 'abcde'.repeat(2));
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));

      await waitFor(() =>
        expect(backend.requests.find((r) => r.path === 'disable')?.body).toEqual({
          code: 'ABCDE-ABCDE',
        })
      );
    });

    it('does not send anything until both fields are valid', async () => {
      const { user } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));

      expect(await within(modal).findByText(PASSWORD_REQUIRED_MESSAGE)).toBeInTheDocument();
      expect(backend.requests.filter((r) => r.path === 'disable')).toEqual([]);
    });

    it('says the password or the code is wrong, without saying which, on the backend 400 (AC7)', async () => {
      apiServer.use(
        http.post(`${API}/mfa/disable`, () =>
          HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
        )
      );
      const { user, onSessionEnded } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await fillReauth(user, modal);
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));

      expect(await within(modal).findByRole('alert')).toHaveTextContent(
        texts.errors.invalidPasswordOrCode
      );
      expect(onSessionEnded).not.toHaveBeenCalled();
    });

    it('says the password is wrong when the backend answers false, keeping the modal open', async () => {
      apiServer.use(http.post(`${API}/mfa/disable`, () => HttpResponse.json(false)));
      const { user, onSessionEnded } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await fillReauth(user, modal);
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));

      expect(await within(modal).findByRole('alert')).toHaveTextContent(texts.errors.wrongPassword);
      expect(onSessionEnded).not.toHaveBeenCalled();
    });

    it('shows the translated throttle / lockout message (AC7)', async () => {
      apiServer.use(
        http.post(`${API}/mfa/disable`, () =>
          HttpResponse.json({ message: 'Too many', errorCode: 'GLOBAL-003' }, { status: 429 })
        )
      );
      const { user } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await fillReauth(user, modal);
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));

      expect(await within(modal).findByRole('alert')).toHaveTextContent(
        texts.errors.tooManyAttempts
      );
    });

    it('keeps the Idempotency-Key of the opening across retries, so a repeated submit never runs twice', async () => {
      let attempts = 0;
      apiServer.use(
        http.post(`${API}/mfa/disable`, ({ request }) => {
          backend.requests.push({
            path: 'disable',
            key: request.headers.get('Idempotency-Key'),
            credential: null,
            body: null,
          });
          attempts += 1;
          return attempts === 1
            ? HttpResponse.json({ message: 'Invalid', errorCode: 'AUTH-008' }, { status: 400 })
            : HttpResponse.json(true);
        })
      );
      const { user } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await fillReauth(user, modal);
      await user.click(within(modal).getByRole('button', { name: texts.disable.submit }));
      await within(modal).findByRole('alert');
      // Ant Design keeps the spinner icon in the button (so in its name) while its leave motion runs, which jsdom never
      // ends: the name is matched loosely.
      await user.click(
        await within(modal).findByRole('button', { name: new RegExp(texts.disable.submit) })
      );

      await waitFor(() => expect(attempts).toBe(2));
      const keys = backend.requests.filter((r) => r.path === 'disable').map((r) => r.key);
      expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
      expect(keys[1]).toMatch(/^[0-9a-f-]{36}$/);
      // The backend releases the key when a request fails, so the corrected retry can reuse it.
      expect(keys[1]).toBe(keys[0]);
    });

    it('regenerates the recovery codes and shows them once', async () => {
      const { user } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.regenerateButton }));
      const modal = await dialog();
      await fillReauth(user, modal);
      await user.click(within(modal).getByRole('button', { name: texts.regenerate.submit }));

      expect(await within(modal).findByText(texts.codes.title)).toBeInTheDocument();
      expect(within(modal).getByText(RECOVERY_CODES[3] as string)).toBeInTheDocument();
      const request = backend.requests.find((r) => r.path === 'recovery-codes');
      expect(request?.credential).toBe(btoa(PASSWORD));
      expect(request?.key).toMatch(/^[0-9a-f-]{36}$/);

      await user.click(within(modal).getByRole('checkbox', { name: texts.codes.savedCheckbox }));
      await user.click(within(modal).getByRole('button', { name: texts.codes.done }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.queryByText(RECOVERY_CODES[3] as string)).not.toBeInTheDocument();
    });

    it('has no axe violations in the password and code modal (AC10)', async () => {
      const { user } = await renderWithUser();

      await user.click(await screen.findByRole('button', { name: texts.section.disableButton }));
      const modal = await dialog();
      await within(modal).findByLabelText(texts.passwordCode.passwordLabel);

      expect(await accessibilityViolations(document.body)).toEqual([]);
    });
  });
});
