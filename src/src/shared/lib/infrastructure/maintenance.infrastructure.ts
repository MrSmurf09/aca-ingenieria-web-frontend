// Constants
import { MaintenanceConst } from '@shared/lib/core/constants/infrastructure/maintenance.const';
import { ApiConst } from '@shared/lib/core/constants/infrastructure/api.const';

// Libraries
import axios from 'axios';

// Types
import type { MaintenanceState } from './infrastructure.type';

// External store: the HTTP layer lives in `shared/` and cannot import from `features/` or `app/`, so it reports the
// maintenance here and the UI subscribes (`useSyncExternalStore`). The snapshot is replaced, never mutated, so React
// can compare it by reference.
const INACTIVE: MaintenanceState = { active: false, retryAfterSeconds: null };

let state: MaintenanceState = INACTIVE;
const listeners = new Set<() => void>();

function publish(next: MaintenanceState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

// Called by the HTTP layer when the backend answers its maintenance error. Repeated calls with the same value
// (every blocked request reports it) do not notify again.
function activate(retryAfterSeconds: number | null) {
  if (state.active && state.retryAfterSeconds === retryAfterSeconds) return;
  publish({ active: true, retryAfterSeconds });
}

function clear() {
  if (!state.active) return;
  publish(INACTIVE);
}

// Seconds between two automatic checks: the backend's Retry-After kept inside the min/max window.
function getCheckIntervalSeconds(retryAfterSeconds: number | null) {
  const wanted = retryAfterSeconds ?? MaintenanceConst.DEFAULT_RETRY_AFTER_SECONDS;
  return Math.min(
    Math.max(wanted, MaintenanceConst.MIN_CHECK_SECONDS),
    MaintenanceConst.MAX_CHECK_SECONDS
  );
}

// Asks the backend whether it is serving again. A bare axios call on purpose: the shared client would try to refresh
// an expired session on a 401 and would report the maintenance again, and a probe must do neither. Without a
// response (backend restarting, no network) it is not serving yet.
async function isBackendAvailable(): Promise<boolean> {
  try {
    const response = await axios.get(
      `${ApiConst.DOMAIN}${ApiConst.API}${MaintenanceConst.PROBE_URL}`,
      {
        timeout: MaintenanceConst.PROBE_TIMEOUT_MS,
        validateStatus: () => true,
      }
    );
    return !MaintenanceConst.UNAVAILABLE_STATUSES.includes(response.status);
  } catch {
    return false;
  }
}

export const MaintenanceInfrastructure = {
  subscribe,
  getSnapshot,
  activate,
  clear,
  getCheckIntervalSeconds,
  isBackendAvailable,
};
