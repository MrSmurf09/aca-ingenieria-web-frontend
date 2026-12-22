// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { ApartmentsEndPoints } from './apartments.end-points';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Types
import type {
  ApartmentBodyDto,
  ApartmentListQuery,
  ApartmentPageDto,
  AvailableResidentDto,
  ResidentRelation,
} from '../types';

// Every call answers its data or throws the API error, so React Query can tell them apart.
function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (data !== null && data !== undefined) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listApartmentsService({ page, limit, search }: ApartmentListQuery) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) query.set('search', search.trim());
  return unwrap(
    await HttpInfrastructure.get<ApartmentPageDto>({
      url: `${ApartmentsEndPoints.LIST}?${query.toString()}`,
    })
  );
}

export async function listAvailableResidentsService() {
  return unwrap(
    await HttpInfrastructure.get<AvailableResidentDto[]>({
      url: ApartmentsEndPoints.AVAILABLE_RESIDENTS,
    })
  );
}

export async function createApartmentService(body: ApartmentBodyDto) {
  return unwrap(
    await HttpInfrastructure.post<{ id: number }>({ url: ApartmentsEndPoints.CREATE, body })
  );
}

export async function updateApartmentService(id: number, body: ApartmentBodyDto) {
  return unwrap(
    await HttpInfrastructure.put<boolean>({ url: ApartmentsEndPoints.UPDATE(id), body })
  );
}

export async function removeApartmentService(id: number) {
  return unwrap(await HttpInfrastructure.delete<boolean>({ url: ApartmentsEndPoints.REMOVE(id) }));
}

export async function assignResidentService(
  id: number,
  body: { userId: number; relation: ResidentRelation }
) {
  return unwrap(
    await HttpInfrastructure.post<boolean>({ url: ApartmentsEndPoints.ASSIGN(id), body })
  );
}

export async function unassignResidentService(id: number, userId: number) {
  return unwrap(
    await HttpInfrastructure.delete<boolean>({ url: ApartmentsEndPoints.UNASSIGN(id, userId) })
  );
}
