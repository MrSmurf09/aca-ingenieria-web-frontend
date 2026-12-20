// Infrastructure
import { LocalStorageInfrastructure } from '@shared/lib/infrastructure/local-storage.infrastructure';

export type AnalyticsUserId = string | number;

// One key per account; the default (no key, unreadable value) is "not granted".
export const consentStorageKey = (userId: AnalyticsUserId) => `analytics-consent:${userId}`;

export const getConsent = (userId: AnalyticsUserId): boolean => {
  try {
    return LocalStorageInfrastructure.get<unknown>(consentStorageKey(userId), true) === true;
  } catch {
    return false;
  }
};

export const setConsent = (userId: AnalyticsUserId, granted: boolean) =>
  LocalStorageInfrastructure.set(consentStorageKey(userId), granted);
