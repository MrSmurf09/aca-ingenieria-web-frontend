// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { env } from '@shared/lib/core/env';
import { i18n, i18nReady, loadLocales } from '@shared/translations/i18n';
import { apiServer } from '../../../../test/api-handlers';
import { renderPage } from '../../../../test/render-page';
import texts from '@shared/translations/locales/es/user-administration.json';
import { DeleteUserModal } from './delete-user-modal.component';

beforeAll(async () => {
  apiServer.listen({ onUnhandledFrame: 'error' });
  await i18nReady;
  await i18n.changeLanguage('es');
  await loadLocales('es');
});
afterEach(() => apiServer.resetHandlers());
afterAll(() => apiServer.close());

const removeUrl = `${env.apiUrl}${env.api}/user/5`;
const user = { id: 5, name: 'Grace Hopper' };

describe('DeleteUserModal', () => {
  it('asks first and calls DELETE only after confirming', async () => {
    const onDeleted = vi.fn();
    let called = false;
    apiServer.use(
      http.delete(removeUrl, () => {
        called = true;
        return HttpResponse.json(true);
      })
    );
    await renderPage(<DeleteUserModal user={user} onClose={vi.fn()} onDeleted={onDeleted} />);
    expect(await screen.findByText(/Grace Hopper/, {})).toBeDefined();
    expect(called).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: texts.delete.confirm }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(called).toBe(true);
  });

  it('keeps the modal open and explains the last-administrator refusal', async () => {
    const onDeleted = vi.fn();
    apiServer.use(
      http.delete(removeUrl, () =>
        HttpResponse.json({ statusCode: 409, message: 'x', errorCode: 'USER-006' }, { status: 409 })
      )
    );
    await renderPage(<DeleteUserModal user={user} onClose={vi.fn()} onDeleted={onDeleted} />);

    fireEvent.click(await screen.findByRole('button', { name: texts.delete.confirm }));

    expect(await screen.findByText(texts.delete.lastAdmin)).toBeDefined();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('treats an already deleted user as done', async () => {
    const onDeleted = vi.fn();
    apiServer.use(
      http.delete(removeUrl, () =>
        HttpResponse.json({ statusCode: 404, message: 'x', errorCode: 'USER-004' }, { status: 404 })
      )
    );
    await renderPage(<DeleteUserModal user={user} onClose={vi.fn()} onDeleted={onDeleted} />);

    fireEvent.click(await screen.findByRole('button', { name: texts.delete.confirm }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
  });
});
