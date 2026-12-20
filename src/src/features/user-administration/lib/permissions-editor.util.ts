// Types
import type {
  PermissionOverrideDto,
  PermissionOverrideEffect,
  WorkspaceAdminTreeItem,
} from '../types';

// What the permissions editor edits, in one of two modes (user-roles-permissions spec, Flow 21):
// - `user`: a user's permissions = the defaults of their role, adjusted by per-permission overrides (D1).
// - `role`: a role's own permission set, no overrides (reused by the catalog screens, Flow 24).
export type PermissionsSelection =
  | {
      mode: 'user';
      roleDefaults: ReadonlySet<number>;
      overrides: ReadonlyMap<number, PermissionOverrideEffect>;
    }
  | { mode: 'role'; granted: ReadonlySet<number> };

export type PermissionSource = 'role' | 'custom';

export interface WorkspaceCheckState {
  checked: number;
  total: number;
  all: boolean;
  indeterminate: boolean;
}

export function createUserSelection(
  roleDefaults: Iterable<number>,
  overrides: PermissionOverrideDto[]
): PermissionsSelection {
  return {
    mode: 'user',
    roleDefaults: new Set(roleDefaults),
    overrides: new Map(overrides.map(({ permissionId, effect }) => [permissionId, effect])),
  };
}

export function isPermissionChecked(
  selection: PermissionsSelection,
  permissionId: number
): boolean {
  if (selection.mode === 'role') return selection.granted.has(permissionId);
  const override = selection.overrides.get(permissionId);
  if (override === 'grant') return true;
  if (override === 'revoke') return false;
  return selection.roleDefaults.has(permissionId);
}

// Only meaningful in `user` mode: does the value come from the role or from an override?
export function getPermissionSource(
  selection: PermissionsSelection,
  permissionId: number
): PermissionSource {
  return selection.mode === 'user' && selection.overrides.has(permissionId) ? 'custom' : 'role';
}

// Sets every given permission to `checked`. In `user` mode an override is only kept when the value differs
// from the role default, so going back to the default never leaves a redundant override behind.
export function setPermissionsChecked(
  selection: PermissionsSelection,
  permissionIds: number[],
  checked: boolean
): PermissionsSelection {
  if (selection.mode === 'role') {
    const granted = new Set(selection.granted);
    permissionIds.forEach((id) => (checked ? granted.add(id) : granted.delete(id)));
    return { mode: 'role', granted };
  }

  const overrides = new Map(selection.overrides);
  permissionIds.forEach((id) => {
    if (checked === selection.roleDefaults.has(id)) overrides.delete(id);
    else overrides.set(id, checked ? 'grant' : 'revoke');
  });
  return { ...selection, overrides };
}

export function togglePermission(
  selection: PermissionsSelection,
  permissionId: number
): PermissionsSelection {
  return setPermissionsChecked(
    selection,
    [permissionId],
    !isPermissionChecked(selection, permissionId)
  );
}

// Drops the overrides of the given permissions so they follow the role again. No-op in `role` mode.
export function resetToRole(
  selection: PermissionsSelection,
  permissionIds: number[]
): PermissionsSelection {
  if (selection.mode === 'role') return selection;
  const overrides = new Map(selection.overrides);
  permissionIds.forEach((id) => overrides.delete(id));
  return { ...selection, overrides };
}

// Switches the role under a user's selection. Overrides are kept as the explicit choices they are, except the
// ones that now match the new role's default and would only be noise.
export function changeRole(
  selection: PermissionsSelection,
  roleDefaults: Iterable<number>
): PermissionsSelection {
  if (selection.mode === 'role') return selection;
  const defaults = new Set(roleDefaults);
  const overrides = new Map(
    [...selection.overrides].filter(([id, effect]) => (effect === 'grant') !== defaults.has(id))
  );
  return { mode: 'user', roleDefaults: defaults, overrides };
}

// Every permission of a workspace and its descendants.
export function collectPermissionIds(workspace: WorkspaceAdminTreeItem): number[] {
  return [
    ...workspace.permissions.map(({ permissionId }) => permissionId),
    ...workspace.children.flatMap(collectPermissionIds),
  ];
}

export function getWorkspaceCheckState(
  selection: PermissionsSelection,
  workspace: WorkspaceAdminTreeItem
): WorkspaceCheckState {
  const ids = collectPermissionIds(workspace);
  const checked = ids.filter((id) => isPermissionChecked(selection, id)).length;
  return {
    checked,
    total: ids.length,
    all: ids.length > 0 && checked === ids.length,
    indeterminate: checked > 0 && checked < ids.length,
  };
}

export function hasCustomPermissions(
  selection: PermissionsSelection,
  workspace: WorkspaceAdminTreeItem
): boolean {
  return (
    selection.mode === 'user' &&
    collectPermissionIds(workspace).some((id) => selection.overrides.has(id))
  );
}

// Workspaces with nothing to grant anywhere below them are hidden from the editor.
export function hasAnyPermission(workspace: WorkspaceAdminTreeItem): boolean {
  return collectPermissionIds(workspace).length > 0;
}

export function toOverridesDto(selection: PermissionsSelection): PermissionOverrideDto[] {
  if (selection.mode === 'role') return [];
  return [...selection.overrides]
    .map(([permissionId, effect]) => ({ permissionId, effect }))
    .sort((a, b) => a.permissionId - b.permissionId);
}

export function toGrantedIds(selection: PermissionsSelection): number[] {
  if (selection.mode === 'user') return [];
  return [...selection.granted].sort((a, b) => a - b);
}

export function isSameSelection(a: PermissionsSelection, b: PermissionsSelection): boolean {
  if (a.mode === 'role' && b.mode === 'role') {
    return JSON.stringify(toGrantedIds(a)) === JSON.stringify(toGrantedIds(b));
  }
  if (a.mode === 'user' && b.mode === 'user') {
    return JSON.stringify(toOverridesDto(a)) === JSON.stringify(toOverridesDto(b));
  }
  return false;
}
