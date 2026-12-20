import { describe, it, expect } from 'vitest';
import {
  buildActivePermissionIndex,
  buildWorkspaceTreeRows,
  findActivePermission,
  flattenWorkspaceTree,
  getRemovedCatalogPermissions,
  toUpdateWorkspaceDto,
  toWorkspaceFormValues,
  validateActionSchema,
  validateRoleSchema,
  validateWorkspaceSchema,
} from './catalog.util';
import type { CatalogWorkspaceDto, WorkspaceAdminTreeItem } from '../types';

const workspace = (
  overrides: Partial<CatalogWorkspaceDto> & { id: number }
): CatalogWorkspaceDto => ({
  key: `W${overrides.id}`,
  label: `Workspace ${overrides.id}`,
  route: null,
  icon: null,
  group: 0,
  sortOrder: 0,
  parentId: null,
  isActive: true,
  ...overrides,
});

// HOME (group 0) > REPORTS > DAILY, and ADMIN (group 1) as a second root; IDs out of menu order on purpose.
const workspaces = [
  workspace({ id: 4, key: 'DAILY', parentId: 3 }),
  workspace({ id: 2, key: 'ADMIN', group: 1 }),
  workspace({ id: 3, key: 'REPORTS', parentId: 1, sortOrder: 1 }),
  workspace({ id: 1, key: 'HOME' }),
  workspace({ id: 5, key: 'OLD', parentId: 1, isActive: false }),
];

describe('buildWorkspaceTreeRows', () => {
  it('nests by parentId in menu order and leaves no children key on leaves', () => {
    const rows = buildWorkspaceTreeRows(workspaces);

    expect(rows.map((row) => row.key)).toEqual(['HOME', 'ADMIN']);
    expect(rows[0]!.children?.map((row) => row.key)).toEqual(['OLD', 'REPORTS']);
    expect(rows[0]!.children?.[1]!.children?.map((row) => row.key)).toEqual(['DAILY']);
    expect(rows[1]).not.toHaveProperty('children');
  });

  it('keeps a row whose parent is missing as a root', () => {
    const rows = buildWorkspaceTreeRows([workspace({ id: 9, parentId: 99 })]);

    expect(rows.map((row) => row.id)).toEqual([9]);
  });
});

describe('flattenWorkspaceTree', () => {
  it('lists the tree depth-first with the nesting level', () => {
    const ordered = flattenWorkspaceTree(buildWorkspaceTreeRows(workspaces));

    expect(ordered.map(({ workspace: { key }, depth }) => `${key}:${depth}`)).toEqual([
      'HOME:0',
      'OLD:1',
      'REPORTS:1',
      'DAILY:2',
      'ADMIN:0',
    ]);
  });
});

describe('buildActivePermissionIndex', () => {
  it('finds the active permission of a pair and treats a removed one as missing', () => {
    const index = buildActivePermissionIndex([
      { id: 10, workspaceId: 1, actionId: 1, isActive: true },
      { id: 11, workspaceId: 1, actionId: 2, isActive: false },
    ]);

    expect(findActivePermission(index, 1, 1)?.id).toBe(10);
    expect(findActivePermission(index, 1, 2)).toBeUndefined();
    expect(findActivePermission(index, 2, 1)).toBeUndefined();
  });
});

describe('getRemovedCatalogPermissions', () => {
  const tree: WorkspaceAdminTreeItem[] = [
    {
      id: 1,
      key: 'HOME',
      label: 'Home',
      group: 0,
      permissions: [{ permissionId: 1, actionKey: 'VIEW', actionLabel: 'View' }],
      children: [],
    },
    {
      id: 2,
      key: 'PERMISSIONS_ADMINISTRATION',
      label: 'Permissions',
      group: 1,
      permissions: [
        { permissionId: 5, actionKey: 'VIEW', actionLabel: 'View' },
        { permissionId: 6, actionKey: 'MANAGE', actionLabel: 'Manage' },
      ],
      children: [],
    },
  ];

  it('returns only the catalog permissions the new set drops', () => {
    expect(getRemovedCatalogPermissions(tree, [1, 5, 6], [5])).toEqual([6]);
    expect(getRemovedCatalogPermissions(tree, [1, 5, 6], [5, 6])).toEqual([]);
  });

  it('returns nothing when the tree has no catalog workspace', () => {
    expect(getRemovedCatalogPermissions(tree.slice(0, 1), [1], [])).toEqual([]);
  });
});

describe('toUpdateWorkspaceDto', () => {
  it('starts the form from an existing workspace with only the editable fields', () => {
    expect(toWorkspaceFormValues(workspaces[2])).toEqual({
      label: 'Workspace 3',
      icon: '',
      group: 0,
    });
  });

  it('trims the label and sends nothing a client cannot edit', () => {
    expect(toUpdateWorkspaceDto({ label: ' Reports ', icon: 'FiHome', group: 1 })).toEqual({
      label: 'Reports',
      icon: 'FiHome',
      group: 1,
    });
  });
});

describe('catalog schemas', () => {
  it('accepts a valid workspace and rejects an empty label or an unknown group', async () => {
    const validWorkspace = { label: 'Reports', icon: '', group: 0 };

    await expect(validateWorkspaceSchema.isValid(validWorkspace)).resolves.toBe(true);
    await expect(validateWorkspaceSchema.isValid({ ...validWorkspace, label: ' ' })).resolves.toBe(
      false
    );
    await expect(validateWorkspaceSchema.isValid({ ...validWorkspace, group: 2 })).resolves.toBe(
      false
    );
  });

  it('needs only a label for actions and lowercase keys for roles', async () => {
    await expect(validateActionSchema.isValid({ label: 'Export' })).resolves.toBe(true);
    await expect(validateActionSchema.isValid({ label: ' ' })).resolves.toBe(false);
    await expect(validateRoleSchema.isValid({ key: 'auditor', label: 'Auditor' })).resolves.toBe(
      true
    );
    await expect(validateRoleSchema.isValid({ key: 'Auditor', label: 'Auditor' })).resolves.toBe(
      false
    );
    await expect(validateRoleSchema.isValid({ key: 'auditor', label: ' ' })).resolves.toBe(false);
  });
});
