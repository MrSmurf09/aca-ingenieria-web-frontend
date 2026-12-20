// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { page, setAnalyticsAdapter, setAnalyticsUser, track } from './analytics';
import { getConsent, setConsent } from './consent';

// Types
import type { AnalyticsAdapter } from './analytics.port';

const fakeAdapter = (): AnalyticsAdapter => ({ track: vi.fn(), page: vi.fn() });

describe('analytics', () => {
  let adapter: AnalyticsAdapter;

  beforeEach(() => {
    window.localStorage.clear();
    adapter = fakeAdapter();
    setAnalyticsAdapter(adapter);
    setAnalyticsUser(null);
  });

  it('defaults to no consent', () => {
    expect(getConsent(7)).toBe(false);
  });

  it('sends nothing before consent', () => {
    setAnalyticsUser(7);
    track('clicked', { a: 1 });
    page('/home');
    expect(adapter.track).not.toHaveBeenCalled();
    expect(adapter.page).not.toHaveBeenCalled();
  });

  it('delivers after consent', () => {
    setAnalyticsUser(7);
    setConsent(7, true);
    track('clicked', { a: 1 });
    page('/home');
    expect(adapter.track).toHaveBeenCalledWith('clicked', { a: 1 });
    expect(adapter.page).toHaveBeenCalledWith('/home');
  });

  it('keeps consent per user', () => {
    setConsent(7, true);
    setAnalyticsUser(8);
    track('clicked');
    expect(adapter.track).not.toHaveBeenCalled();
  });

  it('sends nothing for an anonymous visitor, even if a consent was stored', () => {
    setConsent(7, true);
    track('clicked');
    page('/login');
    expect(adapter.track).not.toHaveBeenCalled();
    expect(adapter.page).not.toHaveBeenCalled();
  });

  it('logout (user null) stops delivery', () => {
    setConsent(7, true);
    setAnalyticsUser(7);
    track('a');
    setAnalyticsUser(null);
    track('b');
    expect(adapter.track).toHaveBeenCalledTimes(1);
  });

  it('is a safe no-op with the default adapter', () => {
    setAnalyticsAdapter(null);
    setConsent(7, true);
    setAnalyticsUser(7);
    expect(() => track('a')).not.toThrow();
  });
});
