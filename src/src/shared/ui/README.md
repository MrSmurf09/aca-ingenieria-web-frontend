# shared/ui/

Generic, reusable UI components with **no business logic** — pure
presentation, consumed by any feature or page (button, inputs, modal,
table, tabs, switch, pagination, picker, select, loader, skeleton, breadcrumb,
drawer, menu, language switcher, error fallback, initials avatar, tag/pill,
empty state, collapse, page card, QR code).

A component belongs here only if it has no auth calls, no reducer access,
and no navigation decisions. If it needs any of that, it belongs in
`app/layout/` instead (see the root `app/README.md`).

Populated as of `docs/ROADMAP.md` Stage 3.5 — `shared/components/` at the
`src/src/` root no longer exists, everything moved here (including
`menu/` and `change-translations/`, which needed it since they're imported
by `app/layout/navbar-main` and `app/layout/side-nav-main`).

## Dependency rule

`pages → features → shared`. `shared/ui` must not import from `features/`
or `pages/` — enforced by `eslint.config.js`'s scoped `no-restricted-imports`
block (`docs/ROADMAP.md` task 4.3), not just code review.

## Testing and accessibility

- `button.component.test.tsx` / `input-main.component.test.tsx` are the
  reference pattern for testing a `shared/ui` component (Testing Library +
  jsdom, per-file `// @vitest-environment jsdom`): since every component
  here follows the same `{...defaultProps} {...props}` spread with no
  bespoke logic, the actual test target is that override contract, plus
  rendering/interaction smoke tests — not hidden business logic, there
  isn't any (`docs/ROADMAP.md` task 4.2).
- `eslint-plugin-jsx-a11y` runs scoped to this folder only
  (`docs/ROADMAP.md` task 4.4) — a new component here that fails an a11y
  rule (missing `alt`, invalid ARIA, etc.) fails `bun run lint`.
