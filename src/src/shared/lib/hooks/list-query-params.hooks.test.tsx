// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { useListQueryParams } from './list-query-params.hooks';

const FILTER_KEYS = ['role'] as const;

const renderListHook = (initialEntry: string) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
  );
  return renderHook(() => ({ list: useListQueryParams(FILTER_KEYS), location: useLocation() }), {
    wrapper,
  });
};

describe('useListQueryParams', () => {
  it('reads the page, search and filters from the URL', () => {
    const { result } = renderListHook('/users?page=3&q=ana&role=admin&role=member');

    expect(result.current.list.page).toBe(3);
    expect(result.current.list.search).toBe('ana');
    expect(result.current.list.filters.role).toEqual(['admin', 'member']);
  });

  it('defaults to page 1, empty search and no filters', () => {
    const { result } = renderListHook('/users');

    expect(result.current.list.page).toBe(1);
    expect(result.current.list.search).toBe('');
    expect(result.current.list.filters.role).toEqual([]);
  });

  it.each(['0', '-2', 'abc', '1.5'])('falls back to page 1 for the invalid page "%s"', (value) => {
    const { result } = renderListHook(`/users?page=${value}`);

    expect(result.current.list.page).toBe(1);
  });

  it('writes the page to the URL and drops it again on page 1', () => {
    const { result } = renderListHook('/users');

    act(() => result.current.list.setPage(3));
    expect(result.current.location.search).toBe('?page=3');

    act(() => result.current.list.setPage(1));
    expect(result.current.location.search).toBe('');
  });

  it('resets the page when the search changes and keeps the filters', () => {
    const { result } = renderListHook('/users?page=3&role=admin');

    act(() => result.current.list.setSearch('ana'));

    expect(result.current.list.page).toBe(1);
    expect(result.current.list.search).toBe('ana');
    expect(result.current.list.filters.role).toEqual(['admin']);
  });

  it('resets the page when a filter changes and keeps the search', () => {
    const { result } = renderListHook('/users?page=3&q=ana');

    act(() => result.current.list.setFilter('role', ['admin', 'member']));

    expect(result.current.list.page).toBe(1);
    expect(result.current.list.search).toBe('ana');
    expect(result.current.list.filters.role).toEqual(['admin', 'member']);

    act(() => result.current.list.setFilter('role', []));
    expect(result.current.location.search).toBe('?q=ana');
  });
});
