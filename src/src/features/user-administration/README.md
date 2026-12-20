# Feature: user-administration

Admin panel data layer: list users, view/edit a user's basic info, and
view/assign a user's role + permission overrides. Consumed by
`pages/admin/users/*`.

Only import from `@features/user-administration` (this feature's
`index.ts`) — never reach into `api/` or `types.ts` directly from outside
the feature.

## Structure

- `api/user-administration.end-points.ts` — backend routes (all real,
  backed by `base-nestjs-ts`'s `user`, `permissions-administration` and
  `role` controllers — no mocked data in this feature, unlike
  `features/authentication`'s placeholders).
- `api/user-administration.service.ts` — HTTP calls: list/find-one/admin-update
  a user, get the workspace tree with its grantable permissions, get/assign
  a user's effective permissions, list roles.
- `api/user-administration.queries.ts` — TanStack Query hooks on top of the
  services (`useUsersQuery`, `useUserQuery`, `useWorkspaceAdminTreeQuery`,
  `useUserPermissionsQuery`, `useRolesQuery`,
  `useAdminUpdateUserMutation`, `useCreateUserMutation`,
  `useDeleteUserMutation`, `useAssignUserPermissionsMutation`). Pages
  only ever call these hooks, never the raw `*.service.ts` functions.
- `lib/permissions-editor.util.ts` — pure logic of the permissions editor
  over a `PermissionsSelection`, which carries its mode: `user` (role
  defaults + per-permission `grant`/`revoke` overrides, D1) or `role` (a
  role's own permission set, for the catalog screens of Flow 24). Checked
  state, toggle, select-all per module (with an override kept only when it
  differs from the role default), counters, reset to role, role change
  (drops overrides the new role makes redundant), DTO conversion and
  change detection.
- `lib/user-administration.util.ts` — `filterUsers` (search over name,
  nickname and email + role filter, client-side: no pagination, Q5),
  `getRoleTagVariant` (pill color per role key, neutral fallback),
  `validateUserBasicInfoSchema` and `getBasicInfoChanges` (trimmed diff, or
  `null` when nothing changed).
- `lib/user-administration.messages.const.ts` — the Spanish `yup` messages.
- `components/permissions-editor/` — `PermissionsEditorComponent`: one
  collapse panel per module and per sub-module, closed by default, every action
  inline as a row (label, source pill — role default or custom override — in `user` mode,
  checkbox), a select-all checkbox with indeterminate state and a
  `checked/total` counter per module, and a "reset to role" action where a
  module has overrides. Controlled: `value` + `onChange`.
- `types.ts` — DTOs matching the backend's `permissions-administration` and
  `user` response shapes, plus `UserBasicInfoFormValues`.

## Pages that use it

`pages/admin/users/users-list.page.tsx` (table on desktop; accordion cards,
a filters button with a badge and a right drawer at 1024px and below) and
`pages/admin/users/user-detail.page.tsx` (profile card with the access
switch bound to `isState`, basic info, role as single-choice cards, the editor, and one
sticky save button that opens a confirmation and sends only what changed:
`PUT /user/admin-update/:id` and/or `PUT /permissions-administration/users/:userId`).
Layout from `se-21-front-end`'s permissions module, on this template's
tokens (user-roles-permissions spec, Flow 21).

- `components/create-user-modal/` — "New user" form (name, nickname, email,
  role) and the success step. `POST /user/create-user` sends one
  `Idempotency-Key` per opening of the modal and answers with a temporary
  password that is shown **once** (masked, with show and copy buttons) and is
  never persisted anywhere on the client; a replayed request answers without
  it and the modal says so.
  The role selector only offers the roles the caller may assign (backend
  rule `USER-007`): all of them with `PERMISSIONS_ADMINISTRATION.MANAGE`,
  otherwise the active roles whose `permissionIds` (mapped to
  `WORKSPACE.ACTION` keys through the workspace tree) are all among the
  caller's own `/permissions-resolver/me` keys (`getAssignableRoles`). With no
  assignable role the modal says so and disables the submit; a `403 USER-007`
  from the API still shows the backend message.
- `components/delete-user-modal/` — confirmation before `DELETE /user/:id`
  (soft delete). The backend has the last word: it refuses your own account
  and the last active administrator, and the modal shows each reason.

## Tests

`lib/permissions-editor.util.test.ts`, `lib/user-administration.util.test.ts`
and `components/permissions-editor/permissions-editor.component.test.tsx`.
The `api/` layer still has no MSW test (spec item 19). The create and delete
modals have component tests, and `e2e/tests/admin-user-crud.e2e.ts` runs the
whole flow against the real stack: create, first login with the temporary
password, forced change, delete, and the deleted user cannot sign in.

## Endpoints consumed

`GET /user/list-users`, `GET /user/find-one/:id`, `PUT /user/admin-update/:id`,
`GET /permissions-administration/workspace-tree`,
`GET /permissions-administration/users/:userId`,
`PUT /permissions-administration/users/:userId`, `GET /role/get-all`,
`POST /user/create-user`, `DELETE /user/:id` — all
require the caller to have the `USERS_ADMINISTRATION`/`PERMISSIONS_ADMINISTRATION`
permissions on the backend; an unprivileged user gets a `403` from every one
of them.

## Not covered here

Creating/editing the `Workspace`/`Action`/`Permission`/`Role` catalog itself
(as opposed to assigning an existing role + overrides to a user) has no UI
yet — the backend already supports it (`POST`/`PUT`/`DELETE` on each
catalog entity), this feature only consumes the read side plus the
per-user assignment endpoint.
