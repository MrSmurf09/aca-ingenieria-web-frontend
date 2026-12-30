import { describe, it, expect } from 'vitest';
import {
  getLandingRoute,
  buildPermissionTree,
  isContainedAnyRolesRequired,
  isMfaCodeComplete,
  isMfaRequired,
  maskMfaCode,
  validateCodeSchema,
  validateLoginSchema,
  validateNewPasswordSchema,
  validateRecoveryPasswordSchema,
} from './authentication.util';
import { PASSWORD_MISMATCH_MESSAGE } from './authentication.messages.const';
import type { PermissionModule, WorkspaceTreeItem } from '../types';

describe('validateLoginSchema', () => {
  it('rejects an email without a valid domain', async () => {
    await expect(
      validateLoginSchema.validate({ email: 'a@b', password: '1234567890' })
    ).rejects.toThrow();
  });

  it('accepts a valid email and a password of at least 10 characters', async () => {
    await expect(
      validateLoginSchema.validate({ email: 'a@b.com', password: '1234567890' })
    ).resolves.toBeDefined();
  });

  it('rejects a password shorter than 10 characters', async () => {
    await expect(
      validateLoginSchema.validate({ email: 'a@b.com', password: 'short' })
    ).rejects.toThrow();
  });
});

describe('validateRecoveryPasswordSchema', () => {
  it('rejects an email without a valid domain', async () => {
    await expect(validateRecoveryPasswordSchema.validate({ email: 'a@b' })).rejects.toThrow();
  });

  it('accepts a valid email', async () => {
    await expect(
      validateRecoveryPasswordSchema.validate({ email: 'a@b.com' })
    ).resolves.toBeDefined();
  });
});

describe('validateCodeSchema', () => {
  it('rejects a code shorter than 6 digits', async () => {
    await expect(validateCodeSchema.validate({ code: ['1', '2', '3'] })).rejects.toThrow();
  });

  it('accepts a 6-digit code', async () => {
    await expect(
      validateCodeSchema.validate({ code: ['1', '2', '3', '4', '5', '6'] })
    ).resolves.toBeDefined();
  });
});

describe('validateNewPasswordSchema', () => {
  it('rejects a password missing length, a digit, an uppercase letter, and a special character (error code "1234")', async () => {
    await expect(
      validateNewPasswordSchema.validate({
        password: 'short',
        passwordConfirmation: 'short',
      })
    ).rejects.toMatchObject({ message: '1234' });
  });

  it('accepts a password that meets every complexity rule', async () => {
    await expect(
      validateNewPasswordSchema.validate({
        password: 'Abcdefg1!2',
        passwordConfirmation: 'Abcdefg1!2',
      })
    ).resolves.toBeDefined();
  });

  it('rejects when the confirmation does not match the password', async () => {
    await expect(
      validateNewPasswordSchema.validate({
        password: 'Abcdefg1!2',
        passwordConfirmation: 'Different1!2',
      })
    ).rejects.toThrow(PASSWORD_MISMATCH_MESSAGE);
  });
});

describe('isContainedAnyRolesRequired', () => {
  it('returns false when roleToVerify is an empty string', () => {
    expect(isContainedAnyRolesRequired('ADMIN', '')).toBe(false);
  });

  it('returns false when rolesRequired is empty', () => {
    expect(isContainedAnyRolesRequired('', 'ADMIN')).toBe(false);
  });

  it('returns true when the uppercased role string matches rolesRequired', () => {
    expect(isContainedAnyRolesRequired('ADMIN', 'admin')).toBe(true);
  });

  it('returns true when the uppercased role string is in a rolesRequired array', () => {
    expect(isContainedAnyRolesRequired(['ADMIN', 'EDITOR'], 'admin')).toBe(true);
  });

  it('returns false when the uppercased role string is not in rolesRequired', () => {
    expect(isContainedAnyRolesRequired(['ADMIN', 'EDITOR'], 'viewer')).toBe(false);
  });

  // The real shape `protected-routes.route.tsx` passes in production — `PermissionModule[]`, the
  // nav tree built from GET /workspace/get-tree, matched by workspaceKey (the stable catalog key),
  // never by `label` (translated, not stable). Was previously always `false` regardless of content
  // (a known, documented bug) — fixed as part of Flow 10's real nav wiring.
  it('returns true when a top-level module matches by workspaceKey', () => {
    const roles = [
      {
        id: 1,
        workspaceKey: 'USERS_ADMINISTRATION',
        key: 1,
        label: 'Users',
        icon: '',
        route: '/admin/users',
      },
    ];
    expect(isContainedAnyRolesRequired('USERS_ADMINISTRATION', roles)).toBe(true);
  });

  it('returns true when only a nested child module matches by workspaceKey', () => {
    const roles = [
      {
        id: 1,
        workspaceKey: 'CONTROL_PANEL',
        key: 1,
        label: 'Control panel',
        icon: '',
        route: '',
        module: [{ id: 2, workspaceKey: 'TERMS', key: 2, label: 'Terms', icon: '', route: '' }],
      },
    ];
    expect(isContainedAnyRolesRequired('TERMS', roles)).toBe(true);
  });

  it('returns false when no module (top-level or nested) matches by workspaceKey', () => {
    const roles = [
      { id: 1, workspaceKey: 'HOME', key: 1, label: 'Home', icon: '', route: '/home' },
    ];
    expect(isContainedAnyRolesRequired('USERS_ADMINISTRATION', roles)).toBe(false);
  });
});

describe('buildPermissionTree', () => {
  it('drops a node with no direct permission and no surviving children', () => {
    const tree: WorkspaceTreeItem[] = [
      { id: 1, key: 'HOME', label: 'Home', route: '/home', icon: null, group: 0, children: [] },
      {
        id: 2,
        key: 'SETTINGS',
        label: 'Settings',
        route: '/settings',
        icon: null,
        group: 0,
        children: [],
      },
    ];

    const result = buildPermissionTree(tree, new Set(['HOME.VIEW']));

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ workspaceKey: 'HOME', key: 1, route: '/home' });
  });

  it('keeps a group-only parent with no permission of its own when a child survives', () => {
    const tree: WorkspaceTreeItem[] = [
      {
        id: 1,
        key: 'CONTROL_PANEL',
        label: 'Control panel',
        route: '',
        icon: null,
        group: 1,
        children: [
          { id: 2, key: 'TERMS', label: 'Terms', route: '', icon: null, group: 1, children: [] },
          {
            id: 3,
            key: 'CONDITIONS',
            label: 'Conditions',
            route: '',
            icon: null,
            group: 1,
            children: [],
          },
        ],
      },
    ];

    const result = buildPermissionTree(tree, new Set(['TERMS.VIEW']));

    expect(result).toHaveLength(1);
    expect(result[0]?.module).toHaveLength(1);
    expect(result[0]?.module?.[0]).toMatchObject({ workspaceKey: 'TERMS' });
  });

  it('falls back to a default icon when the backend does not provide one yet', () => {
    const tree: WorkspaceTreeItem[] = [
      { id: 1, key: 'HOME', label: 'Home', route: '/home', icon: null, group: 0, children: [] },
    ];

    const result = buildPermissionTree(tree, new Set(['HOME.VIEW']));

    expect(result[0]?.icon).toBe('FiGrid');
  });
});

describe('isMfaRequired', () => {
  const challenge = { mfaRequired: true, challengeToken: 'opaque', expiresInSeconds: 300 };

  it('recognizes the second-factor challenge', () => {
    expect(isMfaRequired(challenge)).toBe(true);
  });

  it('is false for a session, a wrong-credentials answer and anything else', () => {
    expect(isMfaRequired({ token: 'a', refreshToken: 'b' })).toBe(false);
    expect(isMfaRequired(false)).toBe(false);
    expect(isMfaRequired(null)).toBe(false);
    expect(isMfaRequired(undefined)).toBe(false);
    expect(isMfaRequired('mfaRequired')).toBe(false);
  });

  it('needs a challenge token, so a truthy flag alone is not enough', () => {
    expect(isMfaRequired({ mfaRequired: true })).toBe(false);
    expect(isMfaRequired({ mfaRequired: true, challengeToken: 5 })).toBe(false);
    expect(isMfaRequired({ mfaRequired: false, challengeToken: 'opaque' })).toBe(false);
  });
});

describe('maskMfaCode and isMfaCodeComplete', () => {
  it('keeps at most six digits for the app code', () => {
    expect(maskMfaCode('app', '12a3 4-56789')).toBe('123456');
  });

  it('capitalizes a recovery code and puts the dash after the fifth character', () => {
    expect(maskMfaCode('recovery', 'abcde')).toBe('ABCDE');
    expect(maskMfaCode('recovery', 'abcdef')).toBe('ABCDE-F');
    expect(maskMfaCode('recovery', ' abcde-abcde99 ')).toBe('ABCDE-ABCDE');
  });

  it('knows when a code is complete', () => {
    expect(isMfaCodeComplete('app', '12345')).toBe(false);
    expect(isMfaCodeComplete('app', '123456')).toBe(true);
    expect(isMfaCodeComplete('recovery', 'ABCDE-ABCD')).toBe(false);
    expect(isMfaCodeComplete('recovery', 'ABCDE-ABCDE')).toBe(true);
  });
});

describe('getLandingRoute', () => {
  const module = (
    workspaceKey: string,
    route: string,
    children?: PermissionModule[]
  ): PermissionModule =>
    ({
      workspaceKey,
      route,
      key: 1,
      label: workspaceKey,
      icon: '',
      ...(children && { children }),
    }) as PermissionModule;

  it('goes to the panel when the person holds it', () => {
    expect(getLandingRoute([module('HOME', '/home'), module('VISITS', '/visits')])).toBe('/home');
  });

  it('goes to the first module they may open when they have no panel (a resident)', () => {
    expect(
      getLandingRoute([module('VISITS', '/visits'), module('RESERVATIONS', '/reservations')])
    ).toBe('/visits');
  });

  it('looks inside groups, and falls back to the settings when there is nothing else', () => {
    expect(
      getLandingRoute([module('CONFIG', '', [module('USERS_ADMINISTRATION', '/admin/users')])])
    ).toBe('/admin/users');
    expect(getLandingRoute([module('GROUP', '')])).toBe('/settings');
  });

  it('keeps the panel as the default while the permissions are not loaded yet', () => {
    expect(getLandingRoute([])).toBe('/home');
  });
});
