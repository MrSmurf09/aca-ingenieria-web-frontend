// Libraries
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  adminUpdateUserService,
  assignRolePermissionsService,
  assignUserPermissionsService,
  createRoleService,
  createUserService,
  generateTemporaryPasswordService,
  resendActivationService,
  findOneUserService,
  getUserPermissionsService,
  getWorkspaceAdminTreeService,
  listCatalogActionsService,
  listCatalogPermissionsService,
  listCatalogWorkspacesService,
  listRolesService,
  listUsersService,
  removeUserService,
  updateActionService,
  updateRoleService,
  updateWorkspaceService,
} from './user-administration.service';

// Types
import type {
  AdminUpdateUserDto,
  AssignUserPermissionsDto,
  CreateRoleDto,
  CreateUserDto,
  UpdateActionDto,
  UpdateWorkspaceDto,
  UsersListQuery,
} from '../types';

export const userAdministrationQueryKeys = {
  all: ['user-administration'] as const,
  list: ['user-administration', 'list'] as const,
  detail: (id: number) => ['user-administration', 'detail', id] as const,
  workspaceTree: ['user-administration', 'workspace-tree'] as const,
  permissions: (userId: number) => ['user-administration', 'permissions', userId] as const,
  roles: ['user-administration', 'roles'] as const,
  catalogWorkspaces: ['user-administration', 'catalog', 'workspaces'] as const,
  catalogActions: ['user-administration', 'catalog', 'actions'] as const,
  catalogPermissions: ['user-administration', 'catalog', 'permissions'] as const,
};

// One key per page/filter (under `list`, so invalidating `list` refreshes them all). The previous page stays on
// screen while the next one loads, so the table does not flash empty.
export function useUsersQuery(query: UsersListQuery) {
  return useQuery({
    queryKey: [...userAdministrationQueryKeys.list, query] as const,
    queryFn: async () => listUsersService(query),
    placeholderData: keepPreviousData,
  });
}

export function useUserQuery(id: number) {
  return useQuery({
    queryKey: userAdministrationQueryKeys.detail(id),
    queryFn: async () => findOneUserService(id),
    enabled: Number.isFinite(id),
  });
}

export function useWorkspaceAdminTreeQuery() {
  return useQuery({
    queryKey: userAdministrationQueryKeys.workspaceTree,
    queryFn: async () => getWorkspaceAdminTreeService(),
  });
}

export function useUserPermissionsQuery(userId: number) {
  return useQuery({
    queryKey: userAdministrationQueryKeys.permissions(userId),
    queryFn: async () => getUserPermissionsService(userId),
    enabled: Number.isFinite(userId),
  });
}

export function useRolesQuery() {
  return useQuery({
    queryKey: userAdministrationQueryKeys.roles,
    queryFn: async () => listRolesService(),
  });
}

export function useAdminUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: AdminUpdateUserDto }) =>
      adminUpdateUserService(id, body),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.list });
      void queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.detail(id) });
    },
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: CreateUserDto; idempotencyKey: string }) =>
      createUserService(body, idempotencyKey),
    // The answer (with the temporary password) goes only to the caller, never into the query cache.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.list });
    },
  });
}

// Both calls act on one account and answer nothing the list shows, so they do not touch the query cache.
export function useResendActivationMutation() {
  return useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: number; idempotencyKey: string }) =>
      resendActivationService(id, idempotencyKey),
  });
}

export function useGenerateTemporaryPasswordMutation() {
  return useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: number; idempotencyKey: string }) =>
      generateTemporaryPasswordService(id, idempotencyKey),
    // The account is still pending afterwards, so the list does not change.
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => removeUserService(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.all });
    },
  });
}

export function useAssignUserPermissionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, body }: { userId: number; body: AssignUserPermissionsDto }) =>
      assignUserPermissionsService(userId, body),
    onSuccess: (_data, { userId }) => {
      void queryClient.invalidateQueries({
        queryKey: userAdministrationQueryKeys.permissions(userId),
      });
      void queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.list });
    },
  });
}

// Catalog administration (Flow 24). A catalog change can move the workspace tree, the roles and every user's
// effective permissions, so each mutation refreshes the whole feature instead of guessing which keys it touched.

export function useCatalogWorkspacesQuery() {
  return useQuery({
    queryKey: userAdministrationQueryKeys.catalogWorkspaces,
    queryFn: async () => listCatalogWorkspacesService(),
  });
}

export function useCatalogActionsQuery() {
  return useQuery({
    queryKey: userAdministrationQueryKeys.catalogActions,
    queryFn: async () => listCatalogActionsService(),
  });
}

export function useCatalogPermissionsQuery() {
  return useQuery({
    queryKey: userAdministrationQueryKeys.catalogPermissions,
    queryFn: async () => listCatalogPermissionsService(),
  });
}

function useCatalogMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userAdministrationQueryKeys.all });
    },
  });
}

export function useCreateRoleMutation() {
  return useCatalogMutation((body: CreateRoleDto) => createRoleService(body));
}

export function useUpdateRoleMutation() {
  return useCatalogMutation(({ id, label }: { id: number; label: string }) =>
    updateRoleService(id, { label })
  );
}

export function useAssignRolePermissionsMutation() {
  return useCatalogMutation(({ id, permissionIds }: { id: number; permissionIds: number[] }) =>
    assignRolePermissionsService(id, permissionIds)
  );
}

export function useUpdateWorkspaceMutation() {
  return useCatalogMutation(({ id, body }: { id: number; body: UpdateWorkspaceDto }) =>
    updateWorkspaceService(id, body)
  );
}

export function useUpdateActionMutation() {
  return useCatalogMutation(({ id, body }: { id: number; body: UpdateActionDto }) =>
    updateActionService(id, body)
  );
}
