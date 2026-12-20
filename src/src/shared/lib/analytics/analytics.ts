// Consent
import { getConsent } from './consent';

// Types
import type { AnalyticsUserId } from './consent';
import type { AnalyticsAdapter } from './analytics.port';

const noopAdapter: AnalyticsAdapter = { track: () => undefined, page: () => undefined };

let adapter: AnalyticsAdapter = noopAdapter;
let currentUser: AnalyticsUserId | null = null;

export const setAnalyticsAdapter = (next: AnalyticsAdapter | null) => {
  adapter = next ?? noopAdapter;
};

// The app calls it where the profile loads; null (logout, anonymous visitor) stops everything.
export const setAnalyticsUser = (userId: AnalyticsUserId | null | undefined) => {
  currentUser = userId ?? null;
};

const canSend = () => adapter !== noopAdapter && currentUser !== null && getConsent(currentUser);

export const track = (event: string, props?: Record<string, unknown>) => {
  if (canSend()) adapter.track(event, props);
};

export const page = (path: string) => {
  if (canSend()) adapter.page(path);
};
