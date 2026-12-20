import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// The HTTP layer reads the session from localStorage, which doesn't exist under `environment: 'node'`.
const localStorageMock = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn(), remove: vi.fn() }));
vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: localStorageMock,
}));

vi.mock('@/shared/translations/i18n', () => ({
  i18n: { language: 'es', t: (key: string) => key },
}));

import { env } from '@shared/lib/core/env';
import { HttpInfrastructure } from './http.infrastructure';
import { MaintenanceInfrastructure } from './maintenance.infrastructure';

const API_URL = `${env.apiUrl}${env.api}`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  MaintenanceInfrastructure.clear();
  vi.clearAllMocks();
});
afterAll(() => server.close());

const maintenanceResponse = (headers: Record<string, string> = {}) =>
  HttpResponse.json(
    { statusCode: 503, errorCode: 'MAINTENANCE-001', message: 'Under maintenance.' },
    { status: 503, headers }
  );

describe('maintenance detection in the HTTP layer', () => {
  it('reports the maintenance with the Retry-After of the backend', async () => {
    server.use(
      http.get(`${API_URL}/anything`, () => maintenanceResponse({ 'Retry-After': '120' }))
    );

    const { error } = await HttpInfrastructure.get({ url: '/anything' });

    expect(error).toMatchObject({ code: 'MAINTENANCE-001' });
    expect(MaintenanceInfrastructure.getSnapshot()).toEqual({
      active: true,
      retryAfterSeconds: 120,
    });
  });

  it('reports the maintenance without a wait when Retry-After is missing', async () => {
    server.use(http.get(`${API_URL}/anything`, () => maintenanceResponse()));

    await HttpInfrastructure.get({ url: '/anything' });

    expect(MaintenanceInfrastructure.getSnapshot()).toEqual({
      active: true,
      retryAfterSeconds: null,
    });
  });

  it.each([
    ['another 503', 503, { statusCode: 503, errorCode: 'READY-001', message: 'Not ready.' }],
    [
      'the maintenance code with another status',
      500,
      { statusCode: 500, errorCode: 'MAINTENANCE-001' },
    ],
    ['a plain 500', 500, { statusCode: 500, message: 'Internal server error.' }],
  ])('does not treat %s as a maintenance', async (_name, status, body) => {
    server.use(http.get(`${API_URL}/anything`, () => HttpResponse.json(body, { status })));

    await HttpInfrastructure.get({ url: '/anything' });

    expect(MaintenanceInfrastructure.getSnapshot().active).toBe(false);
  });

  // A 502/504 is what the proxy answers while a container restarts, but also a plain gateway failure: they end the
  // session check like before (see ProtectedRoutes) and must not raise the screen, or a false maintenance would loop.
  it.each([
    ['a 502', () => HttpResponse.text('Bad Gateway', { status: 502 })],
    ['a 504', () => HttpResponse.text('Gateway Timeout', { status: 504 })],
    ['a 404', () => HttpResponse.json({ statusCode: 404 }, { status: 404 })],
    ['no response at all', () => HttpResponse.error()],
  ])('does not treat %s as a maintenance', async (_name, resolver) => {
    server.use(http.get(`${API_URL}/anything`, resolver));

    await HttpInfrastructure.get({ url: '/anything' });

    expect(MaintenanceInfrastructure.getSnapshot().active).toBe(false);
  });

  it('keeps the session when the refresh is refused because of the maintenance', async () => {
    localStorageMock.get.mockReturnValue('stored-token');
    server.use(
      http.get(`${API_URL}/secure`, () => HttpResponse.json({ statusCode: 401 }, { status: 401 })),
      http.post(`${API_URL}/authentication/refresh`, () => maintenanceResponse())
    );

    await HttpInfrastructure.get({ url: '/secure' });

    expect(localStorageMock.remove).not.toHaveBeenCalled();
    expect(MaintenanceInfrastructure.getSnapshot().active).toBe(true);
  });
});

describe('MaintenanceInfrastructure', () => {
  it('notifies the subscribers once for repeated reports of the same maintenance', () => {
    const listener = vi.fn();
    const unsubscribe = MaintenanceInfrastructure.subscribe(listener);

    MaintenanceInfrastructure.activate(60);
    MaintenanceInfrastructure.activate(60);
    MaintenanceInfrastructure.clear();
    MaintenanceInfrastructure.clear();
    unsubscribe();
    MaintenanceInfrastructure.activate(60);

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it.each([
    [null, 60],
    [5, 15],
    [30, 30],
    [300, 60],
  ])('checks every %j seconds -> %i', (retryAfter, expected) => {
    expect(MaintenanceInfrastructure.getCheckIntervalSeconds(retryAfter)).toBe(expected);
  });

  describe('isBackendAvailable', () => {
    const probe = `${API_URL}/permissions-resolver/me`;

    it.each([
      ['a 401 (open, no session)', 401, true],
      ['a 200', 200, true],
      ['a 500 (the app is up)', 500, true],
      ['the maintenance 503', 503, false],
      ['a 502 from the proxy', 502, false],
      ['a 504 from the proxy', 504, false],
    ])('answers %s', async (_name, status, expected) => {
      server.use(http.get(probe, () => HttpResponse.json({}, { status })));

      await expect(MaintenanceInfrastructure.isBackendAvailable()).resolves.toBe(expected);
    });

    it('is not available when there is no response', async () => {
      server.use(http.get(probe, () => HttpResponse.error()));

      await expect(MaintenanceInfrastructure.isBackendAvailable()).resolves.toBe(false);
    });

    it('does not report the maintenance again nor touch the session', async () => {
      server.use(http.get(probe, () => maintenanceResponse()));

      await MaintenanceInfrastructure.isBackendAvailable();

      expect(MaintenanceInfrastructure.getSnapshot().active).toBe(false);
      expect(localStorageMock.remove).not.toHaveBeenCalled();
    });
  });
});
