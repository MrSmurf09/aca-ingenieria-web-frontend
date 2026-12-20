// Libraries
import * as Yup from 'yup';

// Messages
import {
  EMAIL_INVALID_MESSAGE,
  NAME_MIN_LENGTH_MESSAGE,
  NICKNAME_MIN_LENGTH_MESSAGE,
  REQUIRED_MESSAGE,
} from './user-administration.messages.const';

// Types
import type { TagVariant } from '@shared/ui/tag/tag.component.type';
import type {
  AdminUpdateUserDto,
  CreateUserDto,
  RoleDto,
  WorkspaceAdminTreeItem,
  UserBasicInfoFormValues,
  UserListItemDto,
  UsersListQuery,
} from '../types';

// Repeats `roleKeys` once per role (?roleKeys=admin&roleKeys=member), as the backend reads them.
export function buildUsersListQueryString({
  page,
  limit,
  search,
  roleKeys,
}: UsersListQuery): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const term = search.trim();
  if (term) params.set('search', term);
  roleKeys.forEach((roleKey) => params.append('roleKeys', roleKey));
  return params.toString();
}

// The two seeded roles get their own color; any role a project adds later falls back to a neutral pill.
const ROLE_TAG_VARIANTS: Record<string, TagVariant> = {
  admin: 'primary',
  member: 'info',
};

export function getRoleTagVariant(roleKey: string | null): TagVariant {
  return (roleKey && ROLE_TAG_VARIANTS[roleKey]) || 'default';
}

export const validateUserBasicInfoSchema = Yup.object({
  name: Yup.string().trim().min(3, NAME_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
  nickName: Yup.string().trim().min(3, NICKNAME_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
  email: Yup.string().trim().email(EMAIL_INVALID_MESSAGE).required(REQUIRED_MESSAGE),
  isState: Yup.boolean().required(),
});

// Only what changed (trimmed), or null when nothing did — the page then skips PUT /user/admin-update entirely.
export function getBasicInfoChanges(
  user: Pick<UserListItemDto, 'name' | 'nickName' | 'email' | 'isState'>,
  values: UserBasicInfoFormValues
): AdminUpdateUserDto | null {
  const changes: AdminUpdateUserDto = {};
  (['name', 'nickName', 'email'] as const).forEach((field) => {
    const value = values[field].trim();
    if (value !== user[field]) changes[field] = value;
  });
  if (values.isState !== user.isState) changes.isState = values.isState;
  return Object.keys(changes).length > 0 ? changes : null;
}

export const validateCreateUserSchema = Yup.object({
  name: Yup.string().trim().min(3, NAME_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
  nickName: Yup.string().trim().min(3, NICKNAME_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
  email: Yup.string().trim().email(EMAIL_INVALID_MESSAGE).required(REQUIRED_MESSAGE),
  roleId: Yup.number().nullable().required(REQUIRED_MESSAGE),
});

// The trimmed body for POST /user/create-user, or null while the role is still unpicked.
export function toCreateUserDto(values: {
  name: string;
  nickName: string;
  email: string;
  roleId: number | null;
}): CreateUserDto | null {
  if (values.roleId === null) return null;
  return {
    name: values.name.trim(),
    nickName: values.nickName.trim(),
    email: values.email.trim(),
    roleId: values.roleId,
  };
}

// "WORKSPACE.ACTION" of every permission id in the catalog tree, the same key the backend resolves for a user.
function buildPermissionKeyById(tree: WorkspaceAdminTreeItem[]): Map<number, string> {
  const keys = new Map<number, string>();
  const visit = (nodes: WorkspaceAdminTreeItem[]) =>
    nodes.forEach((node) => {
      node.permissions.forEach(({ permissionId, actionKey }) =>
        keys.set(permissionId, `${node.key}.${actionKey}`)
      );
      visit(node.children);
    });
  visit(tree);
  return keys;
}

// Mirrors the backend rule on POST /user/create-user (anti privilege escalation): whoever holds the catalog MANAGE
// permission assigns any role; anyone else only the active roles whose permissions are all among their own.
export function getAssignableRoles(
  roles: RoleDto[],
  tree: WorkspaceAdminTreeItem[],
  myPermissionKeys: ReadonlySet<string>,
  managePermissionKey: string
): RoleDto[] {
  const active = roles.filter((role) => role.isActive);
  if (myPermissionKeys.has(managePermissionKey)) return active;
  const keyById = buildPermissionKeyById(tree);
  return active.filter((role) =>
    role.permissionIds.every((id) => {
      const key = keyById.get(id);
      return key !== undefined && myPermissionKeys.has(key);
    })
  );
}
