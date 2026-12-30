// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { UserAdministrationEndPoints } from './user-administration.end-points';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Utils
import { buildUsersListQueryString } from '../lib/user-administration.util';

// Types
import type {
  AdminUpdateUserDto,
  AssignUserPermissionsDto,
  CatalogActionDto,
  CatalogPermissionDto,
  CatalogWorkspaceDto,
  CreateRoleDto,
  CreatedUserDto,
  TemporaryPasswordDto,
  CreateUserDto,
  RoleDto,
  UserListItemDto,
  UpdateActionDto,
  UpdateWorkspaceDto,
  UserPermissionsDto,
  UsersListQuery,
  PaginatedResponse,
  WorkspaceAdminTreeItem,
} from '../types';

export async function listUsersService(query: UsersListQuery) {
  const { data, error } = await HttpInfrastructure.get<PaginatedResponse<UserListItemDto>>({
    url: `${UserAdministrationEndPoints.LIST_USERS}?${buildUsersListQueryString(query)}`,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function findOneUserService(id: number) {
  const { data, error } = await HttpInfrastructure.get<UserListItemDto>({
    url: UserAdministrationEndPoints.FIND_ONE(id),
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function adminUpdateUserService(id: number, body: AdminUpdateUserDto) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: UserAdministrationEndPoints.ADMIN_UPDATE(id),
    body,
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// `idempotencyKey` is one UUID per opening of the create modal: a retry of the same submit never creates two accounts.
export async function createUserService(body: CreateUserDto, idempotencyKey: string) {
  const { data, error } = await HttpInfrastructure.post<CreatedUserDto>({
    url: UserAdministrationEndPoints.CREATE_USER,
    body,
    headers: { 'Idempotency-Key': idempotencyKey },
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// One key per opening of the invitation panel: a double click never sends two emails.
export async function resendActivationService(id: number, idempotencyKey: string) {
  const { data, error } = await HttpInfrastructure.post<boolean>({
    url: UserAdministrationEndPoints.RESEND_ACTIVATION(id),
    headers: { 'Idempotency-Key': idempotencyKey },
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// The answer carries a password once: it is never cached and the caller keeps it in component state only.
export async function generateTemporaryPasswordService(id: number, idempotencyKey: string) {
  const { data, error } = await HttpInfrastructure.post<TemporaryPasswordDto>({
    url: UserAdministrationEndPoints.TEMPORARY_PASSWORD(id),
    headers: { 'Idempotency-Key': idempotencyKey },
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function removeUserService(id: number) {
  const { data, error } = await HttpInfrastructure.delete<boolean>({
    url: UserAdministrationEndPoints.REMOVE_USER(id),
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function getWorkspaceAdminTreeService() {
  const { data, error } = await HttpInfrastructure.get<WorkspaceAdminTreeItem[]>({
    url: UserAdministrationEndPoints.WORKSPACE_TREE,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function getUserPermissionsService(userId: number) {
  const { data, error } = await HttpInfrastructure.get<UserPermissionsDto>({
    url: UserAdministrationEndPoints.GET_USER_PERMISSIONS(userId),
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function assignUserPermissionsService(userId: number, body: AssignUserPermissionsDto) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: UserAdministrationEndPoints.ASSIGN_USER_PERMISSIONS(userId),
    body,
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listRolesService() {
  const { data, error } = await HttpInfrastructure.get<RoleDto[]>({
    url: UserAdministrationEndPoints.LIST_ROLES,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Catalog administration (Flow 24). The backend returns `true` on update/remove/assign, so those check
// `data !== null` like adminUpdateUserService; creates return the new row.

export async function createRoleService(body: CreateRoleDto) {
  const { data, error } = await HttpInfrastructure.post<RoleDto>({
    url: UserAdministrationEndPoints.CREATE_ROLE,
    body,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function updateRoleService(id: number, body: { label: string }) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: UserAdministrationEndPoints.UPDATE_ROLE(id),
    body,
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function assignRolePermissionsService(id: number, permissionIds: number[]) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: UserAdministrationEndPoints.ASSIGN_ROLE_PERMISSIONS(id),
    body: { permissionIds },
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listCatalogWorkspacesService() {
  const { data, error } = await HttpInfrastructure.get<CatalogWorkspaceDto[]>({
    url: UserAdministrationEndPoints.LIST_WORKSPACES,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function updateWorkspaceService(id: number, body: UpdateWorkspaceDto) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: UserAdministrationEndPoints.UPDATE_WORKSPACE(id),
    body,
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listCatalogActionsService() {
  const { data, error } = await HttpInfrastructure.get<CatalogActionDto[]>({
    url: UserAdministrationEndPoints.LIST_ACTIONS,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function updateActionService(id: number, body: UpdateActionDto) {
  const { data, error } = await HttpInfrastructure.put<boolean>({
    url: UserAdministrationEndPoints.UPDATE_ACTION(id),
    body,
  });

  if (data !== null) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listCatalogPermissionsService() {
  const { data, error } = await HttpInfrastructure.get<CatalogPermissionDto[]>({
    url: UserAdministrationEndPoints.LIST_PERMISSIONS,
  });

  if (data) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}
