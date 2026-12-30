// The workspace that gates the catalog screen and the permissions-administration endpoints (backend
// common/constants/global/workspace-keys.json). Its MANAGE permission unlocks the catalog edit controls.
export const CATALOG_WORKSPACE_KEY = 'PERMISSIONS_ADMINISTRATION';
export const CATALOG_MANAGE_PERMISSION_KEY = `${CATALOG_WORKSPACE_KEY}.MANAGE`;

// The role that must keep access to the catalog: removing it would lock every administrator out (Flow 24).
export const ADMIN_ROLE_KEY = 'admin';

// Permission that lets an administrator edit other users (backend USERS_ADMINISTRATION.EDIT): it also gates removing
// another user's profile photo.
export const USERS_EDIT_PERMISSION_KEY = 'USERS_ADMINISTRATION.EDIT';

// Permissions that show the "New user" and "Delete" actions (the backend enforces them anyway).
export const USERS_CREATE_PERMISSION_KEY = 'USERS_ADMINISTRATION.CREATE';
export const USERS_DELETE_PERMISSION_KEY = 'USERS_ADMINISTRATION.DELETE';

// Backend error codes the user screens react to (user.errors.json).
export const USER_EMAIL_TAKEN_CODE = 'USER-001';
export const USER_NICKNAME_TAKEN_CODE = 'USER-002';
export const USER_NOT_FOUND_CODE = 'USER-004';
export const USER_DELETE_SELF_CODE = 'USER-005';
export const USER_DELETE_LAST_ADMIN_CODE = 'USER-006';
// The account was already activated (account-activation.errors.json).
export const USER_ALREADY_ACTIVE_CODE = 'ACTIVATION-002';
export const USER_ROLE_NOT_ASSIGNABLE_CODE = 'USER-007';
