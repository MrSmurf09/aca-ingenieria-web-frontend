// The only thing the app knows about a provider. A project registers its own with setAnalyticsAdapter.
export interface AnalyticsAdapter {
  track(event: string, props?: Record<string, unknown>): void;
  page(path: string): void;
}
