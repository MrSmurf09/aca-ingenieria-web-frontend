// Libraries
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  actOnReservationService,
  createReservationService,
  listCommonAreasService,
  listReservationsService,
  removeCommonAreaService,
  removeReservationService,
  saveCommonAreaService,
} from './reservations.service';

// Types
import type {
  CommonAreaBodyDto,
  ReservationAction,
  ReservationBodyDto,
  ReservationStatus,
} from '../types';

const KEY = ['reservations'] as const;

export function useCommonAreasQuery(enabled = true) {
  return useQuery({
    queryKey: [...KEY, 'areas'] as const,
    queryFn: async () => listCommonAreasService(),
    enabled,
  });
}

export function useReservationsQuery(
  page: number,
  limit: number,
  status: ReservationStatus | undefined
) {
  return useQuery({
    queryKey: [...KEY, 'list', page, limit, status] as const,
    queryFn: async () => listReservationsService(page, limit, status),
    placeholderData: keepPreviousData,
    staleTime: 15 * 1000,
  });
}

// Also refreshed after a failure: the usual cause is that someone else changed the data first.
function useReservationMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: KEY }) });
}

export const useSaveCommonAreaMutation = () =>
  useReservationMutation(async ({ id, body }: { id: number | null; body: CommonAreaBodyDto }) =>
    saveCommonAreaService(id, body)
  );

export const useRemoveCommonAreaMutation = () => useReservationMutation(removeCommonAreaService);

export const useRemoveReservationMutation = () => useReservationMutation(removeReservationService);

export const useCreateReservationMutation = () =>
  useReservationMutation(async (body: ReservationBodyDto) => createReservationService(body));

export const useReservationActionMutation = () =>
  useReservationMutation(async ({ id, action }: { id: number; action: ReservationAction }) =>
    actOnReservationService(id, action)
  );
