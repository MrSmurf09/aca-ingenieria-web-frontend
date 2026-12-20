> 🇬🇧 **English** · [🇪🇸 Español](./README.es.md)

# base-react-ts-vite

Base template (academic use) for React + TypeScript + Vite front-end
projects. It provides reusable infrastructure (HTTP client, auth
scaffolding, i18n, alerts, store) so a new project doesn't rebuild the
basics from scratch.

**This is not a business app.** The auth services
(`getPermissionsAuthenticationService`, `getUserRolesAuthenticationService`)
return mocked data on purpose — they're placeholders to be replaced by
whatever real backend the consuming project integrates with, not a bug.

## Why this structure

- **`pages → features → shared`, not a classic layered split.** A
  `controllers/services/models` layout groups code by _technical role_;
  this template groups it by _business domain_ instead (`features/<name>/`),
  so everything one feature needs — its API calls, store slice, types,
  validation messages — lives together and can be understood (or deleted)
  as a unit. `shared/` only holds code with no business meaning (generic
  UI wrappers, the HTTP client, hooks), and `pages/` only wires routes to
  features. The rule is enforced mechanically by `eslint.config.js`'s
  `no-restricted-imports` blocks, not just by convention.
- **The double `src/src/` nesting is intentional**, an organizational
  infrastructure requirement external to this template — don't collapse
  it.
- **Bun, not npm/pnpm/yarn.** Faster installs, a single lockfile
  (`bun.lock`), and one less tool to pin versions for. `src/package.json`'s
  `engines` field actively steers you away from the others.
- **Redux Toolkit for global/cross-feature state, `use-immer` for local
  component state.** Two different problems (shared app state that
  survives navigation vs. a form's working draft) solved with the tool
  that fits each, rather than forcing one state system to do both.
- **A `*.service.ts` / `*.queries.ts` split per feature**, instead of
  calling TanStack Query directly from components: the service is a plain
  `async` fetcher (easy to unit-test, mock-free of React), and the
  `*.queries.ts` file wraps it in `useQuery`/`useMutation` with a query-key
  factory and cache invalidation. See
  `features/authentication/api/authentication.queries.ts` for the
  reference example, or the `integrate-api-endpoint` skill for the full
  pattern.

## Getting started

```bash
git clone https://github.com/MrSmurf09/aca-ingenieria-web-frontend.git
cd aca-ingenieria-web-frontend
mise trust && mise run setup   # installs pinned tools + registers git hooks + `bun install`s src/
cd src
bun run dev                    # http://localhost:5173
```

Where to look first:

1. **An existing feature as the reference implementation** —
   `src/src/features/authentication/` shows the full pattern: end-points,
   types, service, queries, store slice, and its own `README.md`.
2. **Before pushing**, run `bun run check` (lint + typecheck + test + cspell + format check).

## Available Scripts

Run these from `src/`.

### `bun run dev`

Starts the development server.
Open

```bash
http://localhost:5173/
```

in your browser.

### `bun run dev:docker`

Same dev server, bound to `0.0.0.0:8080` for use inside a container (see
`Dockerfile.dev` / `compose.yaml` / `make dev`). Every `make` target except
`down-all` (it deletes volumes and images) also exists as `mise run <name>`.

### `bun run build`

Builds the application for production.
Output is saved in the `dist` folder with optimized bundles.

### `bun run preview`

Serves the production build locally.

### `bun run lint`

Runs ESLint across the entire project.

### `bun run typecheck`

Runs the TypeScript compiler in no-emit mode (`tsc -b`).

### `bun run test`

Runs the Vitest suite.

### `bun run cspell`

Scans the repo for words outside its English dictionary (plus the
project's small allow-list), enforcing the English-only-code rule from
`AGENTS.md`. Also runs automatically as a `pre-commit` hook, but run it
yourself after any non-trivial change — new files/folders, renames, large
edits — instead of waiting for the commit to catch it. When adding
product-facing Spanish text, it only belongs in the two channels
`AGENTS.md` documents (`i18next` JSON locales, `*.messages.const.ts`); a
literal Spanish word anywhere else — including file/folder names — will
fail this check.

### `bun run check`

Runs `lint` + `typecheck` + `test` + `cspell` + `format:check` in sequence —
the one command to run before considering any change done.

### `bun run optimize:svg`

Optimizes all SVG files inside `src/assets` recursively using SVGO.

### `bun run format`

Formats the whole repository with Prettier (not just `src/`), using the root
`.prettierrc` and skipping what `.gitignore` and `.prettierignore` list.
`bun run format:check` verifies it without writing. The pre-commit hook
already formats staged files, so this is mostly for one-off cleanups.

## Environment Variables

To configure the project's environment variables, create a new file named
`.env` inside the `src` directory (`src/.env`). This file will contain all
the environment variables used in the project.

For example, add the following line to the `src/.env` file to set the API
URL:

```bash
VITE_API_URL = http://localhost:3001
VITE_API=/api/v1
```

Note: `authentication.end-points.ts` has default connection values —
change them depending on the back-end project you integrate with.

## Folder Structure

```
src/src/
├── app/                   # Global wiring: providers, routes, store (not owned by a feature)
│   ├── layout/            # App-shell components with business logic (navbar, side nav)
│   ├── providers/         # Alert, Ant Design, TanStack Query
│   ├── routes/            # Route-element wrapper
│   └── store/             # configureStore + root reducer + global `ui` reducer
├── assets/                # Images, icons, central export (@assets)
├── features/               # Business domains — pages → features → shared
│   ├── authentication/
│   └── settings-profile/
├── pages/                  # One folder per page, grouped by module
│   ├── app/
│   ├── authentication/     # login, recovery-password, validate-code, new-password, denied, not-found
│   ├── home/                # showcase page, no domain logic — stays out of features/
│   └── settings/
│       └── profile/
├── routes/                  # App/public/protected/dashboard route trees
└── shared/
    ├── lib/                 # HTTP infra, config/constants, error models, generic hooks, observability (@shared/lib)
    ├── styles/               # Global SCSS (variables, functions, fonts)
    ├── translations/         # i18n (en/es locales)
    └── ui/                   # Generic components: button, inputs, modal, table, etc. (@shared/ui)
```

Each of `app/`, `features/`, `shared/lib/`, `shared/ui/`, and most
individual features/pages has its own `README.md` with the detail one
level down from here.

## BEM Methodology with SCSS

In this project, we follow the **Block-Element-Modifier (BEM)** methodology combined with **SCSS** to maintain a modular, scalable, and maintainable CSS structure.

### BEM Structure

- **Block (`.button`)**: Represents a standalone component that is reusable and independent.
- **Element (`.button__icon`)**: A child element that depends on the block and cannot exist on its own.
- **Modifier (`.button--primary`)**: A variation of the block that alters its appearance or behavior.

### Example in SCSS

```scss
.button {
  border: none;
  color: white;
  cursor: pointer;
  padding: 10px 20px;
  border-radius: 5px;
  background-color: #007bff;

  &__icon {
    margin-right: 8px;
  }

  &--primary {
    background-color: #0056b3;
  }

  &--secondary {
    background-color: #6c757d;
  }
}
```
