// Libraries
import * as Yup from 'yup';

// Messages
import {
  CODE_MIN_LENGTH_MESSAGE,
  EMAIL_INVALID_MESSAGE,
  PASSWORD_CONFIRMATION_REQUIRED_MESSAGE,
  PASSWORD_MIN_LENGTH_MESSAGE,
  PASSWORD_MISMATCH_MESSAGE,
  REQUIRED_MESSAGE,
} from './authentication.messages.const';

// Types
import type {
  MfaCodeMode,
  MfaRequiredResponseDto,
  PermissionModule,
  WorkspaceTreeItem,
} from '../types';

// Only hit when the backend sends no `icon` (shouldn't happen — every catalog workspace has one) or
// a name `shared/lib/core/constants/navigation/nav-icons.const.ts`'s curated map doesn't recognize; that map falls back to
// NAV_ICON_FALLBACK for any unmatched key, so this string just needs to not collide with a real one.
const DEFAULT_WORKSPACE_ICON = 'FiGrid';

function containsWorkspaceKey(required: string[], modules: PermissionModule[]): boolean {
  return modules.some(
    (module) =>
      required.includes(module.workspaceKey) ||
      containsWorkspaceKey(required, module.module ?? module.children ?? [])
  );
}

const HOME_WORKSPACE_KEY = 'HOME';

export function isContainedAnyRolesRequired(
  rolesRequired: string | string[],
  roleToVerify: string | PermissionModule[]
) {
  if (roleToVerify.length === 0 || !rolesRequired) {
    return false;
  }

  const required = Array.isArray(rolesRequired) ? rolesRequired : [rolesRequired];
  const requiredUpper = required.map((role) => role.toUpperCase());

  if (typeof roleToVerify === 'string') {
    return requiredUpper.includes(roleToVerify.toUpperCase());
  }

  return containsWorkspaceKey(requiredUpper, roleToVerify);
}

// Where a person lands after signing in or opening the site: the panel if they hold it, otherwise the first module they
// may open (the tree comes in menu order). A resident has no panel, so they start at their own modules.
export function getLandingRoute(modules: PermissionModule[]): string {
  const flat: PermissionModule[] = [];
  const walk = (nodes: PermissionModule[]) => {
    for (const node of nodes) {
      flat.push(node);
      walk(node.children ?? node.module ?? []);
    }
  };
  walk(modules);
  if (flat.length === 0 || flat.some((node) => node.workspaceKey === HOME_WORKSPACE_KEY))
    return '/home';
  return flat.find((node) => node.route)?.route ?? '/settings';
}

// Keeps a tree node if the caller has any effective permission on it ("<workspaceKey>.<action>" in
// permissionKeys) or at least one of its children survives the same check — a group-only parent
// has no permission of its own but should still show up when a child does. What the menu shows is
// filtered separately (app/routes/nav-menu.util.ts); this tree feeds the route guards too.
export function buildPermissionTree(
  nodes: WorkspaceTreeItem[],
  permissionKeys: Set<string>
): PermissionModule[] {
  const hasOwnPermission = (key: string) =>
    Array.from(permissionKeys).some((permissionKey) => permissionKey.startsWith(`${key}.`));

  const toModule = (node: WorkspaceTreeItem): PermissionModule | null => {
    const children = node.children
      .map(toModule)
      .filter((child): child is PermissionModule => child !== null);

    if (!hasOwnPermission(node.key) && children.length === 0) return null;

    return {
      id: node.id,
      workspaceKey: node.key,
      key: node.id,
      label: node.label,
      route: node.route ?? '',
      group: node.group,
      icon: node.icon ?? DEFAULT_WORKSPACE_ICON,
      module: children,
      children,
    };
  };

  return nodes.map(toModule).filter((module): module is PermissionModule => module !== null);
}

export const validateLoginSchema = Yup.object({
  email: Yup.string()
    .email(EMAIL_INVALID_MESSAGE)
    .test('valid-domain', EMAIL_INVALID_MESSAGE, function (value?: string): boolean {
      if (!value) return false;
      const domain = value.split('@')[1] ?? '';
      return /\.[a-zA-Z]{2,}$/.test(domain);
    })
    .required(REQUIRED_MESSAGE),
  password: Yup.string().min(10, PASSWORD_MIN_LENGTH_MESSAGE).required(REQUIRED_MESSAGE),
});

export const validateRecoveryPasswordSchema = Yup.object({
  email: Yup.string()
    .email(EMAIL_INVALID_MESSAGE)
    .test('valid-domain', EMAIL_INVALID_MESSAGE, function (value?: string): boolean {
      if (!value) return false;
      const domain = value.split('@')[1] ?? '';
      return /\.[a-zA-Z]{2,}$/.test(domain);
    })
    .required(REQUIRED_MESSAGE),
});

export const validateCodeSchema = Yup.object().shape({
  code: Yup.array().required(REQUIRED_MESSAGE).min(6, CODE_MIN_LENGTH_MESSAGE),
});

export const validateNewPasswordSchema = Yup.object({
  password: Yup.string()
    .required('0')
    .test('password-complexity', function () {
      const { createError } = this;
      const value: string = this.parent.password || '';

      let code = '';

      if (value.length < 10) code += '1';

      if (!/\d/.test(value)) code += '2';

      if (!/[A-Z]/.test(value)) code += '3';

      if (!/[^A-Za-z0-9]/.test(value)) code += '4';

      if (code.length > 0) {
        return createError({
          message: code,
        });
      }

      return true;
    }),
  passwordConfirmation: Yup.string()
    .required(PASSWORD_CONFIRMATION_REQUIRED_MESSAGE)
    .oneOf([Yup.ref('password')], PASSWORD_MISMATCH_MESSAGE),
});

// Narrows what login and verification-code answer. Anything that is not a challenge is treated as a session, so this
// must run before a token is read or stored: a challenge is truthy and carries no `token`.
export function isMfaRequired(response: unknown): response is MfaRequiredResponseDto {
  if (typeof response !== 'object' || response === null) return false;
  const candidate = response as Record<string, unknown>;
  return candidate['mfaRequired'] === true && typeof candidate['challengeToken'] === 'string';
}

// A recovery code is 10 characters shown as XXXXX-XXXXX; the app code is 6 digits.
export const APP_CODE_LENGTH = 6;
export const RECOVERY_CODE_LENGTH = 10;
const RECOVERY_GROUP_LENGTH = 5;

// What the field accepts while typing: digits only for the app code; letters and digits, uppercase, with the dash
// after the fifth character for a recovery code. Pasted spaces and dashes are dropped, so a copied code just works.
export function maskMfaCode(mode: MfaCodeMode, value: string): string {
  if (mode === 'app') return value.replace(/\D/g, '').slice(0, APP_CODE_LENGTH);
  const clean = value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, RECOVERY_CODE_LENGTH);
  return clean.length > RECOVERY_GROUP_LENGTH
    ? `${clean.slice(0, RECOVERY_GROUP_LENGTH)}-${clean.slice(RECOVERY_GROUP_LENGTH)}`
    : clean;
}

export function isMfaCodeComplete(mode: MfaCodeMode, value: string): boolean {
  return (
    value.replace(/-/g, '').length === (mode === 'app' ? APP_CODE_LENGTH : RECOVERY_CODE_LENGTH)
  );
}
