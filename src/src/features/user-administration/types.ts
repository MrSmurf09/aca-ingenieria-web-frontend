export interface UserListItemDto {
  id: number;
  name: string;
  nickName: string;
  email: string;
  isState: boolean;
  roleKey: string | null;
  avatarFileId: number | null;
  // Never activated: the person has not chosen a password yet.
  pendingActivation: boolean;
}

// Query of GET /user/list-users (the backend pages, searches and filters).
export interface UsersListQuery {
  page: number;
  limit: number;
  search: string;
  // Role keys to keep; empty keeps every role.
  roleKeys: string[];
}

// Shape of every paged answer of the API; `total` counts the whole match, not the page.
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface UserBasicInfoFormValues {
  name: string;
  nickName: string;
  email: string;
  isState: boolean;
}

export interface AdminUpdateUserDto {
  name?: string;
  nickName?: string;
  email?: string;
  isState?: boolean;
}

export type PermissionOverrideEffect = 'grant' | 'revoke';

export interface PermissionOverrideDto {
  permissionId: number;
  effect: PermissionOverrideEffect;
}

export interface UserPermissionsDto {
  roleId: number | null;
  roleKey: string | null;
  effectivePermissionIds: number[];
  overrides: PermissionOverrideDto[];
}

export interface AssignUserPermissionsDto {
  roleId: number;
  overrides: PermissionOverrideDto[];
}

export interface WorkspacePermissionItem {
  permissionId: number;
  actionKey: string;
  actionLabel: string;
}

export interface WorkspaceAdminTreeItem {
  id: number;
  key: string;
  label: string;
  route?: string;
  group: number;
  sortOrder?: number;
  permissions: WorkspacePermissionItem[];
  children: WorkspaceAdminTreeItem[];
}

export interface RoleDto {
  id: number;
  key: string;
  label: string;
  isActive?: boolean;
  permissionIds: number[];
}

// Catalog administration (user-roles-permissions spec, Flow 24).

// A row of GET /workspace/get-all: flat, inactive workspaces included.
export interface CatalogWorkspaceDto {
  id: number;
  key: string;
  label: string;
  route: string | null;
  icon: string | null;
  group: number;
  sortOrder: number;
  parentId: number | null;
  isActive: boolean;
}

// Modules are created in the database; the screen only edits what a client understands (D13).
export interface UpdateWorkspaceDto {
  label: string;
  icon: string;
  group: number;
}

export interface CatalogActionDto {
  id: number;
  key: string;
  label: string;
  isActive: boolean;
}

// Actions are created in the database too (D13); a client only renames one.
export interface UpdateActionDto {
  label: string;
}

export interface CatalogPermissionDto {
  id: number;
  workspaceId: number;
  actionId: number;
  isActive: boolean;
}

export interface CreateRoleDto {
  key: string;
  label: string;
}

// Body of POST /user/create-user: the account is born with this role and a server-generated temporary password.
export interface CreateUserDto {
  name: string;
  nickName: string;
  email: string;
  roleId: number;
}

// What the API answers once. `temporaryPassword` is null when the answer is an idempotent replay: the secret is not kept.
export interface CreatedUserDto {
  id: number;
}

export interface TemporaryPasswordDto {
  temporaryPassword: string | null;
}

export interface CreateUserFormValues {
  name: string;
  nickName: string;
  email: string;
  // null until the administrator picks one (a Select with no value).
  roleId: number | null;
}
