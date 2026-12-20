# shared/lib/

Cross-cutting, non-UI code shared by every feature: HTTP infrastructure,
app-wide config/constants, error models, and generic hooks. Fully migrated
as of `docs/ROADMAP.md` Stage 3.8 — the `src/src/` root no longer has
`core/`, `infrastructure/`, `models/`, or `hooks/`.

- `core/` — config (`dayjs.config.ts`) and constants (`api.const.ts`,
  `header.const.ts`, `local-storage.const.ts`, `errors/*.const.ts`).
- `infrastructure/` — the HTTP layer (`http.infrastructure.ts` →
  `external-api.infrastructure.ts`), plus `local-storage.infrastructure.ts`
  and `infrastructure.type.ts`.
- `models/` — error models/DAO (`ErrorExternalAppModel`,
  `ErrorInternalAppModel`, `build-error-internal-app/*`).
- `hooks/` — generic hooks (`dimensions.hooks.ts`).
- `observability/` — `sentry.ts` (`initSentry()`) and `logger.ts`
  (`logError(error, context?)`, always safe to call — it's a no-op network
  call when Sentry is disabled). Added by `docs/ROADMAP.md` task 4.9.
- `analytics/` — a port, not a provider. `analytics.port.ts` (`AnalyticsAdapter`),
  `analytics.ts` (`track`, `page`, `setAnalyticsAdapter`, `setAnalyticsUser`; a
  no-op adapter by default), `consent.ts` (`getConsent` / `setConsent`, stored
  per user in `localStorage`) and `page-tracking.ts` (`usePageTracking`,
  `sanitizePath`, which turns numeric/UUID segments into `:id` and ignores the
  query string and hash). Nothing is sent without an adapter, a signed-in user
  and that user's consent. See _Analytics_ in `DESIGN.md`.

## Dependency rule

`pages → features → shared`. `shared/lib` must not import from `features/`
or `pages/`.
