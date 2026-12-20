# Feature: maintenance

Closes the whole UI with a maintenance screen while the backend is in maintenance mode, and reopens it by itself
when the backend serves again. The backend (`base-nestjs-ts`, `core/maintenance/`) answers every route with `503`,
`errorCode: 'MAINTENANCE-001'` and a `Retry-After` header while the `MAINTENANCE_MODE` row of `system_constants`
is active.

Only import from `@features/maintenance` (this feature's `index.ts`).

## How it works

- `shared/lib/infrastructure/external-api.infrastructure.ts` detects that 503 (status and error code, not the
  status alone) and reports it to `MaintenanceInfrastructure.activate(retryAfterSeconds)`. A refresh of the session
  refused only because of the maintenance does not log the user out.
- `shared/lib/infrastructure/maintenance.infrastructure.ts` is a small external store (`shared/` cannot import from
  `features/`). It also holds the probe, `isBackendAvailable()`: a bare `GET` to `MaintenanceConst.PROBE_URL`
  (`/permissions-resolver/me`, any route outside the backend's maintenance exemption works) that does not go through the
  shared axios client, so it neither refreshes sessions nor reports the maintenance again.
- `components/maintenance-gate` is mounted in `pages/app/app.page.tsx` around the router. While the maintenance is
  active it renders `components/maintenance-screen` instead of the app. It checks the probe when the user presses
  retry and automatically every `Retry-After` seconds, kept between 15 and 60. When the backend answers anything
  other than 502/503/504, the app is rendered again (the router remounts on the current URL and its queries refetch).
- The screen texts live in `shared/translations/locales/{es,en}/maintenance.json`.

## Notes

- The backend's `/health` and `/ready` are exempt from the maintenance, so they cannot be used as the probe.
- The backend exposes `retry-after` through CORS (`exposedHeaders`); without it the gate uses its default wait.
- While the backend container restarts, the proxy answers (502/504) instead of the backend: the screen only appears
  once a request has received the maintenance 503, so a restart on its own shows the usual connection errors.
