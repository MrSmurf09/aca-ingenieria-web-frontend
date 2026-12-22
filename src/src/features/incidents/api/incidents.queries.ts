// Libraries
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  changeIncidentStatusService,
  commentIncidentService,
  createIncidentService,
  findIncidentService,
  listIncidentsService,
  removeIncidentService,
  updateIncidentService,
} from './incidents.service';

// Types
import type { IncidentBodyDto, IncidentListQuery, IncidentStatus } from '../types';

const KEY = ['incidents'] as const;

export function useIncidentsQuery(query: IncidentListQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query] as const,
    queryFn: async () => listIncidentsService(query),
    placeholderData: keepPreviousData,
    staleTime: 15 * 1000,
  });
}

export function useIncidentQuery(id: number) {
  return useQuery({
    queryKey: [...KEY, 'detail', id] as const,
    queryFn: async () => findIncidentService(id),
    staleTime: 5 * 1000,
  });
}

export function useSaveIncidentMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: number | null;
      body: IncidentBodyDto;
    }): Promise<unknown> =>
      id === null ? createIncidentService(body) : updateIncidentService(id, body),
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

// Also refreshed after a failure: the usual cause is that someone else changed the incident first.
export function useChangeIncidentStatusMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: IncidentStatus }) =>
      changeIncidentStatusService(id, status),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRemoveIncidentMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => removeIncidentService(id),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCommentIncidentMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: string }) =>
      commentIncidentService(id, body),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
