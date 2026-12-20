import { describe, expect, it } from 'vitest';

import { ErrorExternalAppModel } from './error-external-app.model';
import { hasErrorStatus } from './error-external-app.util';

describe('hasErrorStatus', () => {
  it('matches the HTTP status of a backend error', () => {
    const error = new ErrorExternalAppModel('GLOBAL-003', 'Too many', '', '', 429);

    expect(hasErrorStatus(error, 429)).toBe(true);
    expect(hasErrorStatus(error, 401)).toBe(false);
  });

  it('is false for an error with no status and for anything that is not a backend error', () => {
    expect(hasErrorStatus(new ErrorExternalAppModel('REQ_IFT_001', 'Network'), 429)).toBe(false);
    expect(hasErrorStatus(new Error('boom'), 429)).toBe(false);
    expect(hasErrorStatus(undefined, 429)).toBe(false);
  });
});
