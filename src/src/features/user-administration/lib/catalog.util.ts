// Libraries
import * as Yup from 'yup';

// Constants
import { CATALOG_WORKSPACE_KEY } from './catalog.const';

// Messages
import { CATALOG_KEY_LOWER_MESSAGE, REQUIRED_MESSAGE } from './user-administration.messages.const';

// Types
import type {
  CatalogPermissionDto,
  CatalogWorkspaceDto,
  UpdateWorkspaceDto,
  WorkspaceAdminTreeItem,
} from '../types';

export interface WorkspaceTreeRow extends CatalogWorkspaceDto {
  // Omitted (not an empty array) on leaves, so antd's Table shows no expand icon for them.
  children?: WorkspaceTreeRow[];
}

export interface OrderedWorkspace {
  workspace: CatalogWorkspaceDto;
  depth: number;
}

export interface WorkspaceFormValues {
  label: string;
  icon: string;
  group: number;
}

const byMenuOrder = (a: CatalogWorkspaceDto, b: CatalogWorkspaceDto) =>
  a.group - b.group || a.sortOrder - b.sortOrder || a.id - b.id;

// The flat GET /workspace/get-all list nested by parentId, in menu order. A row whose parent is missing becomes a
// root, so nothing is ever hidden.
export function buildWorkspaceTreeRows(workspaces: CatalogWorkspaceDto[]): WorkspaceTreeRow[] {
  const ids = new Set(workspaces.map(({ id }) => id));
  const build = (parentId: number | null): WorkspaceTreeRow[] =>
    workspaces
      .filter((workspace) =>
        parentId === null
          ? workspace.parentId === null || !ids.has(workspace.parentId)
          : workspace.parentId === parentId
      )
      .sort(byMenuOrder)
      .map((workspace) => {
        const children = build(workspace.id);
        return children.length > 0 ? { ...workspace, children } : { ...workspace };
      });
  return build(null);
}

// Depth-first menu order with the nesting level: the rows of the permissions matrix.
export function flattenWorkspaceTree(rows: WorkspaceTreeRow[], depth = 0): OrderedWorkspace[] {
  return rows.flatMap(({ children, ...workspace }) => [
    { workspace, depth },
    ...flattenWorkspaceTree(children ?? [], depth + 1),
  ]);
}

const pairKey = (workspaceId: number, actionId: number) => `${workspaceId}:${actionId}`;

// The active permission of every workspace/action pair; removed (inactive) pairs are left out.
export function buildActivePermissionIndex(
  permissions: CatalogPermissionDto[]
): Map<string, CatalogPermissionDto> {
  return new Map(
    permissions
      .filter((permission) => permission.isActive)
      .map((permission) => [pairKey(permission.workspaceId, permission.actionId), permission])
  );
}

export function findActivePermission(
  index: Map<string, CatalogPermissionDto>,
  workspaceId: number,
  actionId: number
): CatalogPermissionDto | undefined {
  return index.get(pairKey(workspaceId, actionId));
}

// Permission ids of the catalog workspace (and below it) that `next` no longer grants but `previous` did.
export function getRemovedCatalogPermissions(
  workspaceTree: WorkspaceAdminTreeItem[],
  previous: number[],
  next: number[]
): number[] {
  const collect = (node: WorkspaceAdminTreeItem): number[] => [
    ...node.permissions.map(({ permissionId }) => permissionId),
    ...node.children.flatMap(collect),
  ];
  const findCatalog = (nodes: WorkspaceAdminTreeItem[]): WorkspaceAdminTreeItem | undefined =>
    nodes.find((node) => node.key === CATALOG_WORKSPACE_KEY) ??
    nodes.map((node) => findCatalog(node.children)).find(Boolean);

  const catalog = findCatalog(workspaceTree);
  if (!catalog) return [];
  const kept = new Set(next);
  const catalogIds = new Set(collect(catalog));
  return previous.filter((id) => catalogIds.has(id) && !kept.has(id));
}

export function toWorkspaceFormValues(workspace?: CatalogWorkspaceDto): WorkspaceFormValues {
  return {
    label: workspace?.label ?? '',
    icon: workspace?.icon ?? '',
    group: workspace?.group ?? 0,
  };
}

// Body for PUT /workspace/update/:id: only the fields a client edits. An empty icon is sent as '' to clear it.
export function toUpdateWorkspaceDto(values: WorkspaceFormValues): UpdateWorkspaceDto {
  return { label: values.label.trim(), icon: values.icon, group: values.group };
}

const label = Yup.string().trim().required(REQUIRED_MESSAGE);

export const validateWorkspaceSchema = Yup.object({
  label,
  icon: Yup.string(),
  group: Yup.number().oneOf([0, 1]).required(REQUIRED_MESSAGE),
});

export const validateActionSchema = Yup.object({ label });

export const validateRoleSchema = Yup.object({
  key: Yup.string()
    .trim()
    .matches(/^[a-z][a-z0-9_-]*$/, CATALOG_KEY_LOWER_MESSAGE)
    .required(REQUIRED_MESSAGE),
  label,
});
