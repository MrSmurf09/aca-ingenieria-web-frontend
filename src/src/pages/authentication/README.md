# Feature: authentication

Login, password recovery, and permission validation. The business logic
(services, reducer, validation schemas) has been migrated to
`features/authentication/` (`docs/ROADMAP.md` task 3.2 — done); see
`features/authentication/README.md` for that side. This README only covers
the pages, which still live here pending a later stage (moving pages to
compose features is not yet scoped).

## Pages (`pages/authentication/`)

| Page                | Route               | Description                                                                                                                    |
| ------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `login`             | `/login`            | Email + password login (`btoa`-encoded before sending), then the second-factor step in the same page when the account has one. |
| `recovery-password` | `/passwordRecovery` | Requests the recovery code by email.                                                                                           |
| `validate-code`     | `/validateCode`     | Validates the 6-digit code sent to the email (and the second factor, if the account has one).                                  |
| `new-password`      | `/newPassword`      | Sets the new password after the code is validated.                                                                             |
| `denied`            | `/denied`           | Access-denied screen (role without permission).                                                                                |
| `not-found`         | `/notFound`         | 404.                                                                                                                           |

All pages import their business logic exclusively from
`@features/authentication` (never deep imports into the feature).

All 4 pages' UI text (titles, buttons, hints, error/success messages) goes
through `useTranslation('authentication')` + `t()` — the `authentication`
i18next namespace (`shared/translations/locales/{en,es}/authentication.json`)
— not literal Spanish strings in JSX (`docs/ROADMAP.md` task 4.6, done).
The shared "© {year} All rights reserved" footer lives in the `common`
namespace instead (`t('common:rightsReserved', { year })`), since it
repeated identically across all 4 pages.

- `routes/protected-routes.route.tsx` — route gating (`authProcess`, based
  on `getTokenAuthenticationService` from `@features/authentication`).
