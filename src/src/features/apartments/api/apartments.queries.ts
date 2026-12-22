// Libraries
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  assignResidentService,
  createApartmentService,
  listApartmentsService,
  listAvailableResidentsService,
  removeApartmentService,
  unassignResidentService,
  updateApartmentService,
} from './apartments.service';

// Types
import type { ApartmentBodyDto, ApartmentListQuery, ResidentRelation } from '../types';

const KEY = ['apartments'] as const;

export function useApartmentsQuery(query: ApartmentListQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query] as const,
    queryFn: async () => listApartmentsService(query),
    placeholderData: keepPreviousData,
  });
}

export function useAvailableResidentsQuery() {
  return useQuery({
    queryKey: [...KEY, 'available'] as const,
    queryFn: async () => listAvailableResidentsService(),
  });
}

// Every change can move residents and counts around, so the whole feature is loaded again.
function useApartmentMutation<T, R>(mutationFn: (input: T) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export const useSaveApartmentMutation = () =>
  useApartmentMutation(
    async ({ id, body }: { id: number | null; body: ApartmentBodyDto }): Promise<unknown> =>
      id === null ? createApartmentService(body) : updateApartmentService(id, body)
  );

export const useRemoveApartmentMutation = () => useApartmentMutation(removeApartmentService);

export const useAssignResidentMutation = () =>
  useApartmentMutation(
    async ({ id, userId, relation }: { id: number; userId: number; relation: ResidentRelation }) =>
      assignResidentService(id, { userId, relation })
  );

export const useUnassignResidentMutation = () =>
  useApartmentMutation(async ({ id, userId }: { id: number; userId: number }) =>
    unassignResidentService(id, userId)
  );
