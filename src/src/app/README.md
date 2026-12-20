# app/

Global application wiring: things that exist once for the whole app, not
owned by any single feature.

- `providers/` — global React providers (alert, antd theme, TanStack
  Query's `QueryClientProvider` with its devtools, which render only in a
  development build).
- `routes/` — routing setup (public/protected/dashboard routes, the
  route-element wrapper).
- `store/` — Redux store configuration and cross-cutting reducers (e.g. the
  global `ui` alert state).
- `layout/` — app-shell components with business logic (navbar, side nav)
  that decide navigation/auth behavior, as opposed to generic visual
  components in `shared/ui`.

This folder is fully populated as of `docs/ROADMAP.md` Stage 3.6:
`providers/` and `store/configure-store.prod.store.ts`/`root-reducer.store.ts`
(3.1), `layout/navbar-main`, `layout/side-nav-main`, and
`routes/inner-content.route.tsx` (3.5), and `store/ui.reducer.ts` — the
global alert state (3.6) — have all moved here from the legacy root layout.

## Dependency rule

`pages → features → shared`. `app/` sits alongside `features/` as global
wiring; features and pages may import from `app/` (e.g. the store, route
wrappers), but `app/` must not import from a specific feature — **except**
at the three composition-root points that structurally require it:
`store/root-reducer.store.ts` (every feature's reducer has to be registered
somewhere), `routes/inner-content.route.tsx` (builds the nav menu from
`useUserRolesQuery`, the TanStack Query wrapper around
`getUserRolesAuthenticationService`), and
`layout/navbar-main/navbar-main.component.tsx` (logout needs
`getTokenAuthenticationService`/`logoutAuthenticationService`/
`clearKeysAuthenticationService` and the auth reducer setters). All three
are documented exceptions, not violations — don't "fix" them by inventing
an indirection layer.
