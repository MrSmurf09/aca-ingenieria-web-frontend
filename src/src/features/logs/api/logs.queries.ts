// Libraries
import { keepPreviousData, useQuery } from '@tanstack/react-query';

// Services
import {
  findActivityService,
  findErrorService,
  listActivityService,
  listErrorsService,
  listLogModulesService,
} from './logs.service';

// Types
import type { ActivityListQuery, ErrorListQuery } from '../types';

const KEY = ['logs'] as const;

// The trail grows while the page is open: a short stale time keeps a revisit fresh without refetching on every render.
export function useActivityQuery(query: ActivityListQuery) {
  return useQuery({
    queryKey: [...KEY, 'activity', query] as const,
    queryFn: async () => listActivityService(query),
    placeholderData: keepPreviousData,
    staleTime: 10 * 1000,
  });
}

export function useLogModulesQuery() {
  return useQuery({
    queryKey: [...KEY, 'modules'] as const,
    queryFn: async () => listLogModulesService(),
    staleTime: 60 * 1000,
  });
}

export function useActivityDetailQuery(id: number | null) {
  return useQuery({
    queryKey: [...KEY, 'activity-detail', id] as const,
    queryFn: async () => findActivityService(id as number),
    enabled: id !== null,
    staleTime: 60 * 1000,
  });
}

export function useErrorsQuery(query: ErrorListQuery) {
  return useQuery({
    queryKey: [...KEY, 'errors', query] as const,
    queryFn: async () => listErrorsService(query),
    placeholderData: keepPreviousData,
    staleTime: 10 * 1000,
  });
}

export function useErrorDetailQuery(id: number | null) {
  return useQuery({
    queryKey: [...KEY, 'error-detail', id] as const,
    queryFn: async () => findErrorService(id as number),
    enabled: id !== null,
    staleTime: 60 * 1000,
  });
}
