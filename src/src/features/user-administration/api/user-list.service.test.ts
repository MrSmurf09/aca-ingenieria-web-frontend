import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// The HTTP layer reads the token from localStorage, which doesn't exist under `environment: 'node'`.
vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));

import { UserAdministrationEndPoints } from './user-administration.end-points';
import { listUsersService } from './user-administration.service';
import { env } from '@shared/lib/core/env';

const API_URL = `${env.apiUrl}${env.api}`;

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('listUsersService (server paging)', () => {
  it('sends page, limit, search and every role key, and returns the page as is (AC1)', async () => {
    let received: URLSearchParams | undefined;
    const page = {
      items: [
        {
          id: 7,
          name: 'Ada',
          nickName: 'ada',
          email: 'a@example.com',
          isState: true,
          roleKey: 'admin',
        },
      ],
      total: 21,
      page: 3,
      limit: 10,
    };
    server.use(
      http.get(`${API_URL}${UserAdministrationEndPoints.LIST_USERS}`, ({ request }) => {
        received = new URL(request.url).searchParams;
        return HttpResponse.json(page);
      })
    );

    const result = await listUsersService({
      page: 3,
      limit: 10,
      search: 'ada',
      roleKeys: ['admin', 'member'],
    });

    expect(result).toEqual(page);
    expect(received?.get('page')).toBe('3');
    expect(received?.get('limit')).toBe('10');
    expect(received?.get('search')).toBe('ada');
    expect(received?.getAll('roleKeys')).toEqual(['admin', 'member']);
  });
});
