# Feature: authentication

Login, password recovery, code validation, and role-based route gating.
Consumed by `pages/authentication/*`, `routes/public-routes.route.tsx`,
`routes/protected-routes.route.tsx`, `app/routes/inner-content.route.tsx`,
`app/store/root-reducer.store.ts`, and `app/layout/navbar-main` — the last
three are documented composition-root exceptions to `app → features` (see
`app/README.md`), not violations.

Only import from `@features/authentication` (this feature's `index.ts`) —
never reach into `api/`, `store/`, `lib/`, or `types.ts` directly from
outside the feature.

## Structure

- `api/authentication.service.ts` — HTTP calls (login, validate email/code,
  recover password, validate session, logout) + localStorage persistence of
  token/role/credential/email.
  A wrong password or code (the backend answers `false`, not an error status)
  is thrown as `INVALID_CREDENTIALS_ERROR` / `INVALID_CODE_ERROR`, which the
  pages translate through i18next.
- `api/authentication.end-points.ts` — backend routes.
- `store/authentication.reducer.ts` — RTK slice (`isLogged`, `userLogged`,
  `isCheckingSession`, `isDrawer`, `recoveryToken`, etc. — today driven more
  by localStorage than by this reducer; `isDrawer` and `recoveryToken` are
  the fields actually read from the UI).
- `lib/authentication.util.ts` — `yup` schemas for login, recovery, new
  password, and code validation; `isContainedAnyRolesRequired` (role-based
  route gating used by `protected-routes.route.tsx`, matching a required
  workspace key against a `PermissionModule[]` tree, top-level or nested);
  `buildPermissionTree` (pure function — filters the full catalog tree from
  `GET /workspace/get-tree` down to the nodes the caller has at least one
  effective permission on, from `GET /permissions-resolver/me`, keeping a
  group-only parent when any child survives).
- `lib/authentication.messages.const.ts` — every Spanish literal the `yup`
  schemas above use, one named export per message. `yup` schemas are
  evaluated once at module scope (not per-render), so making them
  `i18next`-reactive would need redesigning every schema as a function —
  disproportionate for this template. This file is the reference pattern
  for that bucket; see the root `AGENTS.md`'s "only things that stay in
  Spanish" section for the two-channel rule this and `i18next` JSON
  together implement.
- `api/authentication.queries.ts` — TanStack Query hooks on top of the raw
  services (`useUserRolesQuery`, consumed by `app/routes/inner-content.route.tsx`
  to build the nav menu; `useValidateSessionQuery`, consumed by
  `protected-routes.route.tsx`). **This is the reference pattern for any new
  feature that reads server state**: a plain `*.service.ts` function stays
  the fetcher (already shaped like a `queryFn` — resolves with data,
  throws on error), and a sibling `*.queries.ts` wraps it in `useQuery`/
  `useMutation` and exports the hook from the feature's `index.ts`. Don't
  call the raw service directly from a component when a query hook exists
  for it — the one exception is a non-React context that can't use hooks
  (e.g. `routes/protected-routes.route.tsx`'s `authProcess()`, a plain
  function run outside the component tree, which still calls
  `getUserRolesAuthenticationService()` directly).
- `types.ts` — DTOs (`LoginDto`, `ValidateEmailDto`, etc.), `PermissionModule`,
  `WorkspaceTreeItem`/`MyPermissionsResponseDto` (the two backend response
  shapes `buildPermissionTree` combines), and the reducer state/payload
  types. Consolidated here per the `features/<name>/` pattern instead of
  split across `api/*.type.ts` and `store/*.type.ts`.

## Real backend integration (no more placeholders)

This template originally shipped `getPermissionsAuthenticationService()`/
`getUserRolesAuthenticationService()` as hardcoded mocks and
`ProtectedRoutes` without real session validation — the standard state for
a project consuming this template with no backend of its own yet (see the
root `AGENTS.md`'s "this is not a business app" note, and the
`integrate-api-endpoint` skill for the general pattern). This repo was
paired with a real `base-nestjs-ts` backend implementing the full RBAC
permissions system (catalog of workspaces/actions/permissions, roles,
per-user overrides) — see that repo's
`.sdd/user-roles-permissions/` for the full design —
so every piece below is now a real integration, not a placeholder:

- `getPermissionsAuthenticationService()` calls `GET /workspace/get-tree`
  (the full catalog, unfiltered) and `GET /permissions-resolver/me` (the
  caller's own effective permission keys), then `buildPermissionTree`
  combines them into the `PermissionModule[]` tree the caller may actually
  see. Called once at login (`login.page.tsx`); the result is persisted via
  `setRolesAuthenticationService`.
- `getUserRolesAuthenticationService()` reads that persisted tree back from
  the `ROL_USER` localStorage key — synchronous, no re-fetch per call.
- `ProtectedRoutes` validates the session against the backend on every
  protected mount via `useValidateSessionQuery` (wrapping
  `validateSessionService`, `GET /authentication/validate-session`): renders
  `LoaderComponent` while pending, clears local session state and redirects
  to `/login` on a `401`, otherwise falls through to the existing
  `roleRequired` gate. `/admin/users` and `/admin/users/:id` additionally
  pass `roleRequired="USERS_ADMINISTRATION"` to a nested `ProtectedRoutes`,
  so a user without that workspace permission is redirected to `/denied`
  even if they navigate to the URL directly (not just hidden from the nav).

A future clone of this template that has no backend yet should revert to
the mock pattern this section replaces — see this feature's git history for
the exact shape, or the `integrate-api-endpoint` skill for how to redo the
integration against a different backend.

## Password recovery flow

1. `/passwordRecovery`: `POST /authentication/validate-email` returns a
   credential identifier, stored in localStorage with the email.
2. `/validateCode`: `POST /authentication/verification-code` (identifier in
   the `credential-identifier` header) returns `false` for a wrong or expired
   code — the service turns it into an error — or a session whose `token`
   is a short-lived access token marked as obtained by code (`amr: otp`). The
   page keeps that token in the reducer's `recoveryToken`, **in memory
   only**: it is a credential, and a page reload just restarts the flow.
3. `/newPassword`: redirects to `/passwordRecovery` when there is no
   `recoveryToken`; otherwise `POST /authentication/recover-password` with
   `Authorization: Bearer <recoveryToken>` and the new password base64 in
   `credential-auth`. The backend takes the account from that token (never
   from a client-supplied identifier) and rejects it with 401 once it is
   older than five minutes; the request interceptor keeps this explicit
   Authorization and never tries a session refresh on that route.

## Mandatory password change (temporary password)

An administrator creates accounts with a temporary password
(`features/user-administration`). Signing in with it returns
`mustChangePassword`, and `LoginPage` sends the person to
`/password-change-required`, where they enter the temporary password and
choose their own; afterwards they sign in again with the new one. Any other
request of a session in that state is refused by the backend with
`GLOBAL-005`, and the HTTP layer
(`shared/lib/infrastructure/external-api.infrastructure.ts`) redirects to the
same screen, so no page can be used before the change.

## Second factor (two-step verification)

Backend contract: `base-nestjs-ts` `.sdd/base-hardening-phase-5/design.md`. Frontend decisions: `.sdd/base-hardening-phase-5/`.

- `POST /authentication/login` and `/verification-code` answer a session, `false` (wrong credentials or code) or, for an
  account with a second factor, `{ mfaRequired: true, challengeToken, expiresInSeconds }`. `isMfaRequired(answer)` narrows
  it, and **it runs before any token is read or stored**: a challenge is truthy and has no `token`.
  `loginAuthenticationService` and `validateCodeAuthenticationService` return the union and store nothing for a challenge.
- `verifyMfaAuthenticationService({ challengeToken, code })` (`POST /authentication/mfa`) trades the challenge and a six-digit
  app code or a recovery code (`XXXXX-XXXXX`) for the session and stores the tokens like the login. A wrong code is `false`
  (thrown as `INVALID_MFA_CODE_ERROR`); an expired or used-up challenge is a 401 the page turns into "log in again"
  (`external-api.infrastructure` never tries a session refresh on that route); `429` is the throttle or the account lockout.
  It sends no `Idempotency-Key`: its answer holds a token pair. `persistSession: false` skips the storage (the password
  recovery, whose session only authorizes the reset).
- `components/mfa-challenge/` — `MfaChallengeComponent`, the step itself: one field for the app code (digits only, submits by
  itself on the sixth) or a recovery code (capitals, dash after the fifth character, sent with the button), with a toggle,
  the field focused when the step or the kind of code changes, errors in a `role="alert"` and "Back". The challenge token is
  **component state of the page that got it** (`login.page.tsx`, `validate-code.page.tsx`): never storage, URL or Redux.
- `login.page.tsx` keeps the challenge in state and swaps the credentials form for the step (not a route). The recovery
  screen (`validate-code.page.tsx`) shows the same component after the email code, then continues to `/newPassword`.

## Social sign-in extension point

`components/social-login-buttons/` renders a divider and one button per entry of `SOCIAL_PROVIDERS`
(`lib/social-providers.const.ts`), and nothing while the list is empty, which it is. No provider, OAuth dependency or route
ships with the base; the const file shows how a project adds one. Whatever the provider returns must end in the same
`mfaRequired` handling as the password login.

## Endpoints consumed

`LOGIN`, `MFA` (`POST /authentication/mfa`), `VALIDATE_EMAIL`, `VALIDATE_CODE`, `RECOVERY_PASSWORD`,
`VALIDATE_TOKEN_SESSION` (`GET /authentication/validate-session`),
`WORKSPACE_TREE` (`GET /workspace/get-tree`), `MY_PERMISSIONS`
(`GET /permissions-resolver/me`) — see `api/authentication.end-points.ts`.
