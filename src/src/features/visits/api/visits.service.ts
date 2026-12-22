// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { VisitsEndPoints } from './visits.end-points';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Types
import type { VisitAction, VisitBodyDto, VisitListQuery, VisitPageDto } from '../types';

// Every call answers its data or throws the API error, so React Query can tell them apart.
function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (data !== null && data !== undefined) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listVisitsService({ page, limit, search, status }: VisitListQuery) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) query.set('search', search.trim());
  if (status) query.set('status', status);
  return unwrap(
    await HttpInfrastructure.get<VisitPageDto>({
      url: `${VisitsEndPoints.LIST}?${query.toString()}`,
    })
  );
}

export async function createVisitService(body: VisitBodyDto) {
  return unwrap(
    await HttpInfrastructure.post<{ id: number }>({ url: VisitsEndPoints.CREATE, body })
  );
}

export async function updateVisitService(id: number, body: VisitBodyDto) {
  return unwrap(await HttpInfrastructure.put<boolean>({ url: VisitsEndPoints.UPDATE(id), body }));
}

export async function removeVisitService(id: number) {
  return unwrap(await HttpInfrastructure.delete<boolean>({ url: VisitsEndPoints.REMOVE(id) }));
}

export async function actOnVisitService(id: number, action: VisitAction) {
  return unwrap(
    await HttpInfrastructure.post<boolean>({ url: VisitsEndPoints.ACTION(id, action), body: {} })
  );
}
