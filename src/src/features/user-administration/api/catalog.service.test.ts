import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// The HTTP layer reads the token from localStorage, which doesn't exist under `environment: 'node'`.
vi.mock('@shared/lib/infrastructure/local-storage.infrastructure', () => ({
  LocalStorageInfrastructure: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));

import { UserAdministrationEndPoints } from './user-administration.end-points';
import {
  assignRolePermissionsService,
  createRoleService,
  listCatalogWorkspacesService,
  updateActionService,
  updateRoleService,
  updateWorkspaceService,
} from './user-administration.service';
import { env } from '@shared/lib/core/env';

const API_URL = `${env.apiUrl}${env.api}`;
const endpoint = (path: string) => `${API_URL}${path}`;

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('catalog services (Flow 24)', () => {
  it('lists every workspace, inactive ones included', async () => {
    const rows = [
      {
        id: 1,
        key: 'HOME',
        label: 'Home',
        route: '/home',
        icon: 'FiHome',
        group: 0,
        sortOrder: 0,
        parentId: null,
        isActive: false,
      },
    ];
    server.use(
      http.get(endpoint(UserAdministrationEndPoints.LIST_WORKSPACES), () => HttpResponse.json(rows))
    );

    await expect(listCatalogWorkspacesService()).resolves.toEqual(rows);
  });

  it('sends the role key and label on create, and only the label on update', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(endpoint(UserAdministrationEndPoints.CREATE_ROLE), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(
          { id: 3, key: 'auditor', label: 'Auditor', permissionIds: [] },
          { status: 201 }
        );
      }),
      http.put(endpoint(UserAdministrationEndPoints.UPDATE_ROLE(3)), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(true);
      })
    );

    await createRoleService({ key: 'auditor', label: 'Auditor' });
    await updateRoleService(3, { label: 'Auditors' });

    expect(bodies).toEqual([{ key: 'auditor', label: 'Auditor' }, { label: 'Auditors' }]);
  });

  it("replaces a role's permission set", async () => {
    let body: unknown;
    server.use(
      http.put(
        endpoint(UserAdministrationEndPoints.ASSIGN_ROLE_PERMISSIONS(3)),
        async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(true);
        }
      )
    );

    await expect(assignRolePermissionsService(3, [1, 5])).resolves.toBe(true);
    expect(body).toEqual({ permissionIds: [1, 5] });
  });

  it('edits a workspace with only its label, icon and group', async () => {
    let body: unknown;
    server.use(
      http.put(endpoint(UserAdministrationEndPoints.UPDATE_WORKSPACE(1)), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(true);
      })
    );

    await expect(
      updateWorkspaceService(1, { label: 'Home', icon: 'FiHome', group: 0 })
    ).resolves.toBe(true);
    expect(body).toEqual({ label: 'Home', icon: 'FiHome', group: 0 });
  });

  it('renames an action with only its label', async () => {
    let body: unknown;
    server.use(
      http.put(endpoint(UserAdministrationEndPoints.UPDATE_ACTION(4)), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(true);
      })
    );

    await updateActionService(4, { label: 'Export' });
    expect(body).toEqual({ label: 'Export' });
  });
});
