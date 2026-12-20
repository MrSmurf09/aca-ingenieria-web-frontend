// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setAnalyticsAdapter, setAnalyticsUser } from './analytics';
import { setConsent } from './consent';
import { sanitizePath, usePageTracking } from './page-tracking';

describe('sanitizePath', () => {
  it.each([
    ['/admin/users/42', '/admin/users/:id'],
    ['/admin/users/42?q=x#a', '/admin/users/:id'],
    ['/users/123e4567-e89b-12d3-a456-426614174000/edit', '/users/:id/edit'],
    ['/home', '/home'],
    ['/', '/'],
  ])('%s -> %s', (input, expected) => {
    expect(sanitizePath(input)).toBe(expected);
  });
});

describe('usePageTracking', () => {
  beforeEach(() => window.localStorage.clear());

  it('reports the sanitized path once consent is granted', () => {
    const adapter = { track: vi.fn(), page: vi.fn() };
    setAnalyticsAdapter(adapter);
    setConsent(7, true);
    setAnalyticsUser(7);

    renderHook(() => usePageTracking(), {
      wrapper: ({ children }) =>
        createElement(MemoryRouter, { initialEntries: ['/admin/users/42?q=x#a'] }, children),
    });

    expect(adapter.page).toHaveBeenCalledWith('/admin/users/:id');
  });
});
