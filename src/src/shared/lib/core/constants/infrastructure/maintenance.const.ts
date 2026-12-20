export const MaintenanceConst = {
  // `errorCode` the backend sends in the 503 it answers to every route while its maintenance mode is on.
  ERROR_CODE: 'MAINTENANCE-001',
  // Any route that is not exempt from the backend's maintenance guard works as a probe: it answers 503 while the
  // maintenance is on and anything else (401 without a session) once it is off.
  PROBE_URL: '/permissions-resolver/me',
  // Statuses that mean "the backend is still not serving" while probing: the maintenance itself and what a proxy
  // answers while the container restarts.
  UNAVAILABLE_STATUSES: [502, 503, 504],
  // Seconds. The backend's Retry-After (300 by default) is too long to wait for a screen the user is looking at, so
  // the automatic re-check uses it clamped between these two values.
  DEFAULT_RETRY_AFTER_SECONDS: 300,
  MIN_CHECK_SECONDS: 15,
  MAX_CHECK_SECONDS: 60,
  PROBE_TIMEOUT_MS: 5_000,
};
