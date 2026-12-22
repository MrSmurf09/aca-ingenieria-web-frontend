// Libraries
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  actOnVisitService,
  createVisitService,
  listVisitsService,
  removeVisitService,
  updateVisitService,
} from './visits.service';

// Types
import type { VisitAction, VisitBodyDto, VisitListQuery } from '../types';

const KEY = ['visits'] as const;

export function useVisitsQuery(query: VisitListQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query] as const,
    queryFn: async () => listVisitsService(query),
    placeholderData: keepPreviousData,
    // The gate and the residents change the same list, so it does not stay cached for long.
    staleTime: 15 * 1000,
  });
}

export function useSaveVisitMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: number | null;
      body: VisitBodyDto;
    }): Promise<unknown> => (id === null ? createVisitService(body) : updateVisitService(id, body)),
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRemoveVisitMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => removeVisitService(id),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

// Also refreshed after a failure: the usual cause is that someone else changed the visit first.
export function useVisitActionMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: number; action: VisitAction }) =>
      actOnVisitService(id, action),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
