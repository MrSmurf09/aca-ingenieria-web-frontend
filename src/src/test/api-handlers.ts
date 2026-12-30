// Libraries
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// Features
import { CATALOG_MANAGE_PERMISSION_KEY } from '@features/user-administration';

// Env
import { env } from '@shared/lib/core/env';
import { HeadersConst } from '@shared/lib/core/constants/infrastructure/header.const';

const url = (path: string) => `${env.apiUrl}${env.api}${path}`;

const users = [
  {
    id: 1,
    name: 'Ada Lovelace',
    nickName: 'ada',
    email: 'ada@example.com',
    isState: true,
    roleKey: 'admin',
    pendingActivation: false,
  },
  {
    id: 2,
    name: 'Grace Hopper',
    nickName: 'grace',
    email: 'grace@example.com',
    isState: false,
    roleKey: 'member',
    pendingActivation: false,
  },
];
const roles = [
  { id: 1, key: 'admin', label: 'Administrator', isActive: true, permissionIds: [10, 11] },
  { id: 2, key: 'member', label: 'Member', isActive: true, permissionIds: [10] },
];
const workspaceTree = [
  {
    id: 1,
    key: 'ADMIN',
    label: 'Administration',
    group: 0,
    permissions: [],
    children: [
      {
        id: 2,
        key: 'USERS',
        label: 'Users',
        group: 0,
        permissions: [
          { permissionId: 10, actionKey: 'VIEW', actionLabel: 'View' },
          { permissionId: 11, actionKey: 'EDIT', actionLabel: 'Edit' },
        ],
        children: [],
      },
    ],
  },
];
const workspaces = [
  {
    id: 1,
    key: 'ADMIN',
    label: 'Administration',
    route: null,
    icon: 'FiSettings',
    group: 0,
    sortOrder: 0,
    parentId: null,
    isActive: true,
  },
  {
    id: 2,
    key: 'USERS',
    label: 'Users',
    route: '/admin/users',
    icon: 'FiUsers',
    group: 0,
    sortOrder: 1,
    parentId: 1,
    isActive: true,
  },
];
const actions = [
  { id: 1, key: 'VIEW', label: 'View', isActive: true },
  { id: 2, key: 'EDIT', label: 'Edit', isActive: true },
];
const permissions = [
  { id: 10, workspaceId: 2, actionId: 1, isActive: true },
  { id: 11, workspaceId: 2, actionId: 2, isActive: true },
];

// The API as the pages call it. The paths are spelled out on purpose: a renamed endpoint then fails here.
// The data every page test reads. Unhandled requests fail the test instead of reaching the network.
export const apiHandlers = [
  http.get(url('/user/list-users'), () =>
    HttpResponse.json({ items: users, total: 12, page: 1, limit: 10 })
  ),
  http.get(url('/user/find-one/1'), () => HttpResponse.json(users[0])),
  http.get(url('/role/get-all'), () => HttpResponse.json(roles)),
  http.get(url('/permissions-administration/workspace-tree'), () =>
    HttpResponse.json(workspaceTree)
  ),
  http.get(url('/permissions-administration/users/1'), () =>
    HttpResponse.json({
      roleId: 1,
      roleKey: 'admin',
      effectivePermissionIds: [10, 11],
      overrides: [],
    })
  ),
  http.get(url('/workspace/get-all'), () => HttpResponse.json(workspaces)),
  http.get(url('/action/get-all'), () => HttpResponse.json(actions)),
  http.get(url('/permission/get-all'), () => HttpResponse.json(permissions)),
  http.get(url('/permissions-resolver/me'), () =>
    HttpResponse.json({ permissionKeys: [CATALOG_MANAGE_PERMISSION_KEY] })
  ),
  // Two-step verification is available and not enrolled yet.
  http.get(url('/mfa/status'), () =>
    HttpResponse.json({ enabled: false, recoveryCodesRemaining: 0 })
  ),
  // The setup asks for the account password (base64 in `credential-auth`): without the header it is a 400 GLOBAL-001. A
  // test that needs a wrong password (400 AUTH-008) or a lockout (429) overrides this with `apiServer.use`.
  http.post(url('/mfa/setup'), ({ request }) =>
    request.headers.get(HeadersConst.CREDENTIAL_AUTH_HEADER)
      ? HttpResponse.json({
          secret: '2222222222222222', // pragma: allowlist secret
          otpauthUri: 'otpauth://totp/Base:ada?secret=2222222222222222', // pragma: allowlist secret
        })
      : HttpResponse.json({ message: 'Missing header', errorCode: 'GLOBAL-001' }, { status: 400 })
  ),
  http.get(url('/user/me'), () =>
    HttpResponse.json({ ...users[0], roleKey: 'admin', roleLabel: 'Administrator' })
  ),
];

export const apiServer = setupServer(...apiHandlers);
