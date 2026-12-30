// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { env } from '@shared/lib/core/env';
import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { apiServer } from '../../../../test/api-handlers';
import { accessibilityViolations, renderPage } from '../../../../test/render-page';
import texts from '@shared/translations/locales/es/user-administration.json';
import { REQUIRED_MESSAGE } from '../../lib/user-administration.messages.const';
import { CreateUserModal } from './create-user-modal.component';

beforeAll(async () => {
  apiServer.listen({ onUnhandledFrame: 'error' });
  await i18nReady;
  await i18n.changeLanguage('es');
  await loadLocales('es');
});
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

const createUrl = `${env.apiUrl}${env.api}/user/create-user`;
const resendUrl = `${env.apiUrl}${env.api}/user/9/resend-activation`;
const temporaryUrl = `${env.apiUrl}${env.api}/user/9/temporary-password`;
const meUrl = `${env.apiUrl}${env.api}/permissions-resolver/me`;
const openRoleSelect = () =>
  fireEvent.mouseDown(screen.getByLabelText(new RegExp(texts.create.roleLabel)));

const fill = async () => {
  fireEvent.change(await screen.findByLabelText(new RegExp(texts.create.nameLabel)), {
    target: { value: 'Grace Hopper' },
  });
  fireEvent.change(screen.getByLabelText(new RegExp(texts.create.nickNameLabel)), {
    target: { value: 'grace' },
  });
  fireEvent.change(screen.getByLabelText(new RegExp(texts.create.emailLabel)), {
    target: { value: 'grace@example.com' },
  });
  fireEvent.mouseDown(screen.getByLabelText(new RegExp(texts.create.roleLabel)));
  fireEvent.click(await screen.findByText('Member'));
};

describe('CreateUserModal', () => {
  it('requires every field before sending anything', async () => {
    let called = false;
    apiServer.use(
      http.post(createUrl, () => {
        called = true;
        return HttpResponse.json({ id: 9 });
      })
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: texts.create.submit }));

    expect((await screen.findAllByText(REQUIRED_MESSAGE)).length).toBeGreaterThanOrEqual(3);
    expect(called).toBe(false);
  });

  it('sends the role and an Idempotency-Key, then says where the instructions went (no password)', async () => {
    let seen: { body: unknown; key: string | null } | undefined;
    apiServer.use(
      http.post(createUrl, async ({ request }) => {
        seen = { body: await request.json(), key: request.headers.get('Idempotency-Key') };
        return HttpResponse.json({ id: 9 });
      })
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await fill();

    fireEvent.click(screen.getByRole('button', { name: texts.create.submit }));

    expect(
      await screen.findByText(texts.invitation.sentText.replace('{{email}}', 'grace@example.com'))
    ).toBeDefined();
    expect(seen?.body).toEqual({
      name: 'Grace Hopper',
      nickName: 'grace',
      email: 'grace@example.com',
      roleId: 2,
    });
    expect(seen?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(screen.queryByTestId('temporary-password')).toBeNull();
  });

  it('sends the email again on request and says the previous link stopped working', async () => {
    apiServer.use(
      http.post(createUrl, () => HttpResponse.json({ id: 9 })),
      http.post(resendUrl, () => HttpResponse.json(true))
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await fill();
    fireEvent.click(screen.getByRole('button', { name: texts.create.submit }));

    fireEvent.click(await screen.findByRole('button', { name: texts.invitation.resend }));

    expect(
      await screen.findByText(texts.invitation.resent.replace('{{email}}', 'grace@example.com'))
    ).toBeDefined();
  });

  it('shows the temporary password only when the backup is asked for, masked until revealed', async () => {
    apiServer.use(
      http.post(createUrl, () => HttpResponse.json({ id: 9 })),
      http.post(temporaryUrl, () => HttpResponse.json({ temporaryPassword: 'Tmp-Secret-123*' }))
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await fill();
    fireEvent.click(screen.getByRole('button', { name: texts.create.submit }));

    fireEvent.click(await screen.findByRole('button', { name: texts.invitation.generatePassword }));

    await waitFor(() => expect(screen.getByTestId('temporary-password')).toBeDefined());
    expect(screen.getByTestId('temporary-password').textContent).not.toContain('Tmp-Secret');
    fireEvent.click(screen.getByRole('button', { name: texts.invitation.showPassword }));
    expect(screen.getByTestId('temporary-password').textContent).toBe('Tmp-Secret-123*');
  });

  it('tells the administrator when the account is already active', async () => {
    apiServer.use(
      http.post(createUrl, () => HttpResponse.json({ id: 9 })),
      http.post(resendUrl, () =>
        HttpResponse.json(
          { statusCode: 409, message: 'x', errorCode: 'ACTIVATION-002' },
          { status: 409 }
        )
      )
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await fill();
    fireEvent.click(screen.getByRole('button', { name: texts.create.submit }));

    fireEvent.click(await screen.findByRole('button', { name: texts.invitation.resend }));

    expect(await screen.findByText(texts.invitation.alreadyActive)).toBeDefined();
  });

  it('shows a taken email next to the form and keeps it open', async () => {
    apiServer.use(
      http.post(createUrl, () =>
        HttpResponse.json({ statusCode: 409, message: 'x', errorCode: 'USER-001' }, { status: 409 })
      )
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await fill();

    fireEvent.click(screen.getByRole('button', { name: texts.create.submit }));

    expect(await screen.findByText(texts.create.emailTaken)).toBeDefined();
  });

  it('offers every role to whoever holds PERMISSIONS_ADMINISTRATION.MANAGE', async () => {
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await screen.findByRole('button', { name: texts.create.submit });

    await waitFor(() => openRoleSelect());

    expect(await screen.findByText('Administrator')).toBeDefined();
    expect(screen.getByText('Member')).toBeDefined();
  });

  it('offers only the roles whose permissions are all among the caller own ones', async () => {
    apiServer.use(http.get(meUrl, () => HttpResponse.json({ permissionKeys: ['USERS.VIEW'] })));
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await screen.findByRole('button', { name: texts.create.submit });

    // Member (permission 10 = USERS.VIEW) fits; Administrator (10 and 11 = USERS.EDIT) does not.
    await waitFor(() => {
      openRoleSelect();
      expect(screen.getByText('Member')).toBeDefined();
    });
    expect(screen.queryByText('Administrator')).toBeNull();
  });

  it('says so and blocks the submit when no role can be assigned', async () => {
    apiServer.use(http.get(meUrl, () => HttpResponse.json({ permissionKeys: [] })));
    await renderPage(<CreateUserModal onClose={vi.fn()} />);

    expect(await screen.findByText(texts.create.noAssignableRoles)).toBeDefined();
    const submit = screen.getByRole('button', { name: texts.create.submit }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
  });

  it('shows the backend message when it answers 403 USER-007', async () => {
    const message = texts.create.roleNotAssignable;
    apiServer.use(
      http.post(createUrl, () =>
        HttpResponse.json({ statusCode: 403, message, errorCode: 'USER-007' }, { status: 403 })
      )
    );
    await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await fill();

    fireEvent.click(screen.getByRole('button', { name: texts.create.submit }));

    expect(await screen.findByText(message)).toBeDefined();
  });

  it('has no axe violations', async () => {
    const { baseElement } = await renderPage(<CreateUserModal onClose={vi.fn()} />);
    await screen.findByRole('button', { name: texts.create.submit });

    expect(await accessibilityViolations(baseElement)).toEqual([]);
  });
});
