import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// The HTTP layer reads the token from localStorage, which doesn't exist under `environment: 'node'`.
vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));

// The active UI language, switched per test.
const i18nMock = vi.hoisted(() => ({ language: 'es', t: (key: string) => key }));
vi.mock('@/shared/translations/i18n', () => ({ i18n: i18nMock }));

vi.mock('@shared/lib/observability/logger', () => ({ logError: vi.fn() }));

import { LocalStorageInfrastructure } from '@shared/lib/infrastructure/local-storage.infrastructure';
import { logError } from '@shared/lib/observability/logger';
import { HttpInfrastructure } from './http.infrastructure';
import { LAST_THEME_KEY } from '@shared/lib/hooks/theme.hooks';
import { env } from '@shared/lib/core/env';

const API_URL = `${env.apiUrl}${env.api}`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  vi.mocked(logError).mockClear();
  server.resetHandlers();
  i18nMock.language = 'es';
});
afterAll(() => server.close());

const captureAcceptLanguage = () => {
  const received: { value: string | null } = { value: null };
  server.use(
    http.get(`${API_URL}/probe`, ({ request }) => {
      received.value = request.headers.get('Accept-Language');
      return HttpResponse.json(true);
    })
  );
  return received;
};

describe('Accept-Language (spec Flow 12)', () => {
  it('sends the language the UI is showing, not the browser default', async () => {
    i18nMock.language = 'en';
    const received = captureAcceptLanguage();

    await HttpInfrastructure.get({ url: '/probe' });

    expect(received.value).toBe('en');
  });

  it('reduces a regional code to a language the backend supports', async () => {
    i18nMock.language = 'es-CO';
    const received = captureAcceptLanguage();

    await HttpInfrastructure.get({ url: '/probe' });

    expect(received.value).toBe('es');
  });

  it('falls back to the default language for anything the app does not ship', async () => {
    i18nMock.language = 'fr';
    const received = captureAcceptLanguage();

    await HttpInfrastructure.get({ url: '/probe' });

    expect(received.value).toBe('es');
  });

  it('keeps an Accept-Language the caller sets explicitly', async () => {
    i18nMock.language = 'es';
    const received = captureAcceptLanguage();

    await HttpInfrastructure.get({ url: '/probe', headers: { 'Accept-Language': 'en' } });

    expect(received.value).toBe('en');
  });
});

describe('backend error body', () => {
  it('maps errorCode and requestId from the body', async () => {
    server.use(
      http.get(`${API_URL}/probe`, () =>
        HttpResponse.json(
          {
            statusCode: 429,
            message: 'Too many attempts.',
            errorCode: 'GLOBAL-003',
            requestId: 'req-1',
            timestamp: '2026-10-27T00:00:00.000Z',
          },
          { status: 429 }
        )
      )
    );

    const { data, error } = await HttpInfrastructure.get({ url: '/probe' });

    expect(data).toBeNull();
    expect(error).toMatchObject({
      code: 'GLOBAL-003',
      message: 'Too many attempts.',
      requestId: 'req-1',
      description: '',
    });
  });

  it('falls back to the x-request-id header when the body has no requestId', async () => {
    server.use(
      http.get(`${API_URL}/probe`, () =>
        HttpResponse.json(
          { statusCode: 400, message: ['first problem', 'second problem'] },
          { status: 400, headers: { 'x-request-id': 'req-header' } }
        )
      )
    );

    const { error } = await HttpInfrastructure.get({ url: '/probe' });

    expect(error).toMatchObject({ message: 'first problem', requestId: 'req-header' });
  });

  it('adds the support reference to the description of a 5xx', async () => {
    server.use(
      http.get(`${API_URL}/probe`, () =>
        HttpResponse.json(
          { statusCode: 500, message: 'Internal server error', requestId: 'req-500' },
          { status: 500 }
        )
      )
    );

    const { error } = await HttpInfrastructure.get({ url: '/probe' });

    expect(error).toMatchObject({
      requestId: 'req-500',
      description: 'errors.infrastructure.requestReference',
    });
  });
});

describe('aborted request', () => {
  it('is not logged or reported: the caller cancelled it on purpose', async () => {
    server.use(
      http.get(`${API_URL}/slow`, async () => {
        await delay('infinite');
        return HttpResponse.json(true);
      })
    );
    const controller = new AbortController();

    const pending = HttpInfrastructure.get({ url: '/slow', signal: controller.signal });
    controller.abort();
    const { data, error } = await pending;

    expect(data).toBeNull();
    expect(error?.code).toBe('REQ_IFT_003');
    expect(logError).not.toHaveBeenCalled();
  });
});

describe('session refresh', () => {
  // A 401 from the second-factor route means the challenge is gone, not that a session expired: refreshing would use
  // a stale refresh token for nothing and could clear the stored session.
  it.each(['/authentication/mfa', '/authentication/login'])(
    'does not try to refresh the session on a 401 from %s',
    async (url) => {
      vi.mocked(LocalStorageInfrastructure.get).mockReturnValue('stored-token');
      server.use(
        http.post(`${API_URL}${url}`, () => HttpResponse.json({ statusCode: 401 }, { status: 401 }))
      );

      const { error } = await HttpInfrastructure.post({ url, body: { code: '000000' } });

      expect(error).toMatchObject({ status: 401 });
      expect(LocalStorageInfrastructure.remove).not.toHaveBeenCalled();
    }
  );

  it('forgets the remembered theme, and only it among the theme keys, when the refresh fails', async () => {
    // No refresh token stored: the refresh cannot even start, so the session ends.
    vi.mocked(LocalStorageInfrastructure.get).mockReturnValue(null);
    server.use(
      http.get(`${API_URL}/protected`, () =>
        HttpResponse.json({ statusCode: 401 }, { status: 401 })
      )
    );

    const { error } = await HttpInfrastructure.get({ url: '/protected' });

    expect(error).toMatchObject({ status: 401 });
    expect(LocalStorageInfrastructure.remove).toHaveBeenCalledWith(LAST_THEME_KEY);
    expect(LocalStorageInfrastructure.remove).not.toHaveBeenCalledWith(
      expect.stringMatching(/^theme:/)
    );
  });
});
