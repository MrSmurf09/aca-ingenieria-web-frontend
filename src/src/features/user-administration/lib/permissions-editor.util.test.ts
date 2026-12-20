import { describe, it, expect } from 'vitest';
import {
  changeRole,
  collectPermissionIds,
  createUserSelection,
  getPermissionSource,
  getWorkspaceCheckState,
  hasAnyPermission,
  hasCustomPermissions,
  isPermissionChecked,
  isSameSelection,
  resetToRole,
  setPermissionsChecked,
  toGrantedIds,
  toOverridesDto,
  togglePermission,
} from './permissions-editor.util';
import type { PermissionsSelection } from './permissions-editor.util';
import type { WorkspaceAdminTreeItem } from '../types';

const permission = (permissionId: number) => ({
  permissionId,
  actionKey: `ACTION_${permissionId}`,
  actionLabel: `Action ${permissionId}`,
});

const workspace = (
  id: number,
  permissionIds: number[],
  children: WorkspaceAdminTreeItem[] = []
): WorkspaceAdminTreeItem => ({
  id,
  key: `W${id}`,
  label: `Workspace ${id}`,
  group: 0,
  permissions: permissionIds.map(permission),
  children,
});

// Module 1 owns permissions 1-2 and has a child with 3-4.
const tree = workspace(1, [1, 2], [workspace(2, [3, 4])]);

describe('user mode', () => {
  const base = createUserSelection([1, 3], [{ permissionId: 2, effect: 'grant' }]);

  it('reads the role default unless an override says otherwise', () => {
    expect(isPermissionChecked(base, 1)).toBe(true);
    expect(isPermissionChecked(base, 2)).toBe(true);
    expect(isPermissionChecked(base, 4)).toBe(false);
    expect(getPermissionSource(base, 1)).toBe('role');
    expect(getPermissionSource(base, 2)).toBe('custom');
  });

  it('adds an override when a toggle moves away from the role default', () => {
    const next = togglePermission(base, 1);

    expect(isPermissionChecked(next, 1)).toBe(false);
    expect(toOverridesDto(next)).toEqual([
      { permissionId: 1, effect: 'revoke' },
      { permissionId: 2, effect: 'grant' },
    ]);
  });

  it('drops the override when a toggle goes back to the role default', () => {
    const next = togglePermission(base, 2);

    expect(isPermissionChecked(next, 2)).toBe(false);
    expect(toOverridesDto(next)).toEqual([]);
  });

  it('never mutates the selection it receives', () => {
    togglePermission(base, 4);

    expect(toOverridesDto(base)).toEqual([{ permissionId: 2, effect: 'grant' }]);
  });

  it('checks a whole module, child included, keeping only the overrides it needs', () => {
    const next = setPermissionsChecked(base, collectPermissionIds(tree), true);

    expect(getWorkspaceCheckState(next, tree)).toEqual({
      checked: 4,
      total: 4,
      all: true,
      indeterminate: false,
    });
    expect(toOverridesDto(next)).toEqual([
      { permissionId: 2, effect: 'grant' },
      { permissionId: 4, effect: 'grant' },
    ]);
  });

  it('reports a partially checked module as indeterminate', () => {
    expect(getWorkspaceCheckState(base, tree)).toEqual({
      checked: 3,
      total: 4,
      all: false,
      indeterminate: true,
    });
  });

  it('resets a module back to the role, removing only its overrides', () => {
    const outside = setPermissionsChecked(base, [9], true);
    const next = resetToRole(outside, collectPermissionIds(tree));

    expect(hasCustomPermissions(next, tree)).toBe(false);
    expect(toOverridesDto(next)).toEqual([{ permissionId: 9, effect: 'grant' }]);
  });

  it('keeps meaningful overrides and drops redundant ones when the role changes', () => {
    const withRevoke = togglePermission(base, 3); // revoke 3, grant 2
    const next = changeRole(withRevoke, [2]);

    // grant 2 is now the default and revoke 3 matches a role without 3: both are redundant and dropped.
    expect(toOverridesDto(next)).toEqual([]);
    expect(isPermissionChecked(next, 2)).toBe(true);
    expect(isPermissionChecked(next, 3)).toBe(false);

    const kept = changeRole(base, [5]);
    expect(toOverridesDto(kept)).toEqual([{ permissionId: 2, effect: 'grant' }]);
  });

  it('compares selections by their overrides, not by object identity', () => {
    expect(isSameSelection(base, togglePermission(togglePermission(base, 4), 4))).toBe(true);
    expect(isSameSelection(base, togglePermission(base, 4))).toBe(false);
  });
});

describe('role mode', () => {
  const role: PermissionsSelection = { mode: 'role', granted: new Set([1]) };

  it('toggles the role set directly and never reports overrides', () => {
    const next = togglePermission(togglePermission(role, 1), 3);

    expect(toGrantedIds(next)).toEqual([3]);
    expect(getPermissionSource(next, 3)).toBe('role');
    expect(toOverridesDto(next)).toEqual([]);
    expect(hasCustomPermissions(next, tree)).toBe(false);
  });

  it('ignores user-only operations', () => {
    expect(resetToRole(role, [1])).toBe(role);
    expect(changeRole(role, [2])).toBe(role);
  });

  it('never equals a user selection', () => {
    expect(isSameSelection(role, createUserSelection([1], []))).toBe(false);
  });
});

describe('tree helpers', () => {
  it('collects the permissions of a workspace and all its descendants', () => {
    expect(collectPermissionIds(tree)).toEqual([1, 2, 3, 4]);
  });

  it('flags workspaces with nothing to grant', () => {
    expect(hasAnyPermission(workspace(3, [], [workspace(4, [])]))).toBe(false);
    expect(hasAnyPermission(tree)).toBe(true);
  });
});
