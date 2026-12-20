// Models
import { ErrorExternalAppModel } from './error-external-app.model';

// True when `error` is a backend failure with that HTTP status (e.g. 429 for a throttled or locked account, 401 for a
// challenge that is gone). Pages use it to pick a translated message instead of the backend's generic one.
export function hasErrorStatus(error: unknown, status: number): boolean {
  return error instanceof ErrorExternalAppModel && error.status === status;
}
