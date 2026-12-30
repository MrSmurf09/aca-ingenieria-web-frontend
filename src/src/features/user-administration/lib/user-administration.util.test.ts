import { describe, it, expect } from 'vitest';
import {
  buildUsersListQueryString,
  getAssignableRoles,
  getBasicInfoChanges,
  getRoleTagVariant,
  validateUserBasicInfoSchema,
} from './user-administration.util';
import { NAME_MIN_LENGTH_MESSAGE } from './user-administration.messages.const';
import type { RoleDto, UserListItemDto, WorkspaceAdminTreeItem } from '../types';

const user = (overrides: Partial<UserListItemDto>): UserListItemDto => ({
  id: 1,
  name: 'Ada Lovelace',
  nickName: 'ada',
  email: 'ada@example.com',
  isState: true,
  roleKey: 'admin',
  avatarFileId: null,
  pendingActivation: false,
  ...overrides,
});

describe('buildUsersListQueryString', () => {
  it('sends paging always, a trimmed search only when not blank, and one roleKeys per role', () => {
    expect(
      buildUsersListQueryString({
        page: 2,
        limit: 10,
        search: '  ada ',
        roleKeys: ['admin', 'member'],
      })
    ).toBe('page=2&limit=10&search=ada&roleKeys=admin&roleKeys=member');
    expect(buildUsersListQueryString({ page: 1, limit: 10, search: '   ', roleKeys: [] })).toBe(
      'page=1&limit=10'
    );
  });

  it('encodes characters the URL reserves', () => {
    expect(
      buildUsersListQueryString({ page: 1, limit: 10, search: '100% & co', roleKeys: [] })
    ).toBe('page=1&limit=10&search=100%25+%26+co');
  });
});

describe('getRoleTagVariant', () => {
  it('colors the seeded roles and falls back to neutral for anything else', () => {
    expect(getRoleTagVariant('admin')).toBe('primary');
    expect(getRoleTagVariant('member')).toBe('info');
    expect(getRoleTagVariant('auditor')).toBe('default');
    expect(getRoleTagVariant(null)).toBe('default');
  });
});

describe('getBasicInfoChanges', () => {
  const base = user({});

  it('returns null when nothing changed, trimming first', () => {
    expect(getBasicInfoChanges(base, { ...base, name: ' Ada Lovelace ' })).toBeNull();
  });

  it('returns only the changed fields, the status included', () => {
    expect(getBasicInfoChanges(base, { ...base, nickName: 'countess ', isState: false })).toEqual({
      nickName: 'countess',
      isState: false,
    });
  });
});

describe('validateUserBasicInfoSchema', () => {
  it('rejects a short name', async () => {
    await expect(validateUserBasicInfoSchema.validate({ ...user({}), name: 'Al' })).rejects.toThrow(
      NAME_MIN_LENGTH_MESSAGE
    );
  });

  it('accepts valid data', async () => {
    await expect(validateUserBasicInfoSchema.validate(user({}))).resolves.toBeTruthy();
  });
});

describe('getAssignableRoles', () => {
  const MANAGE = 'CATALOG.MANAGE';
  const tree: WorkspaceAdminTreeItem[] = [
    {
      id: 1,
      key: 'PARENT',
      label: 'Parent',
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
  const role = (id: number, permissionIds: number[], isActive = true): RoleDto => ({
    id,
    key: `r${id}`,
    label: `Role ${id}`,
    isActive,
    permissionIds,
  });
  const roles = [role(1, [10, 11]), role(2, [10]), role(3, []), role(4, [10], false)];

  it('gives every active role to whoever holds the manage permission', () => {
    expect(getAssignableRoles(roles, tree, new Set([MANAGE]), MANAGE).map((r) => r.id)).toEqual([
      1, 2, 3,
    ]);
  });

  it('gives only the roles whose permissions are a subset of the caller own ones', () => {
    expect(
      getAssignableRoles(roles, tree, new Set(['USERS.VIEW']), MANAGE).map((r) => r.id)
    ).toEqual([2, 3]);
  });

  it('refuses a role with a permission that is not in the catalog tree', () => {
    expect(getAssignableRoles([role(5, [99])], tree, new Set(['USERS.VIEW']), MANAGE)).toEqual([]);
  });
});
