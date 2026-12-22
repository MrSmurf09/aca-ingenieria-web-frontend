// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Types
import type {
  CommonAreaBodyDto,
  CommonAreaDto,
  ReservationAction,
  ReservationBodyDto,
  ReservationPageDto,
  ReservationStatus,
} from '../types';

// Every call answers its data or throws the API error, so React Query can tell them apart.
function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (data !== null && data !== undefined) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listCommonAreasService() {
  return unwrap(await HttpInfrastructure.get<CommonAreaDto[]>({ url: `/common-area/list` }));
}

export async function saveCommonAreaService(id: number | null, body: CommonAreaBodyDto) {
  return id === null
    ? unwrap(await HttpInfrastructure.post<{ id: number }>({ url: `/common-area/create`, body }))
    : unwrap(await HttpInfrastructure.put<boolean>({ url: `/common-area/update/${id}`, body }));
}

export async function removeCommonAreaService(id: number) {
  return unwrap(await HttpInfrastructure.delete<boolean>({ url: `/common-area/${id}` }));
}

export async function removeReservationService(id: number) {
  return unwrap(await HttpInfrastructure.delete<boolean>({ url: `/reservation/${id}` }));
}

export async function listReservationsService(
  page: number,
  limit: number,
  status: ReservationStatus | undefined
) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) query.set('status', status);
  return unwrap(
    await HttpInfrastructure.get<ReservationPageDto>({
      url: `/reservation/list?${query.toString()}`,
    })
  );
}

export async function createReservationService(body: ReservationBodyDto) {
  return unwrap(
    await HttpInfrastructure.post<{ id: number }>({ url: `/reservation/create`, body })
  );
}

export async function actOnReservationService(id: number, action: ReservationAction) {
  return unwrap(
    await HttpInfrastructure.post<boolean>({ url: `/reservation/${id}/${action}`, body: {} })
  );
}
