// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { IncidentsEndPoints } from './incidents.end-points';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Types
import type {
  IncidentBodyDto,
  IncidentDetailDto,
  IncidentListQuery,
  IncidentPageDto,
  IncidentStatus,
} from '../types';

// Every call answers its data or throws the API error, so React Query can tell them apart.
function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (data !== null && data !== undefined) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

export async function listIncidentsService({
  page,
  limit,
  search,
  status,
  priority,
}: IncidentListQuery) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) query.set('search', search.trim());
  if (status) query.set('status', status);
  if (priority) query.set('priority', priority);
  return unwrap(
    await HttpInfrastructure.get<IncidentPageDto>({
      url: `${IncidentsEndPoints.LIST}?${query.toString()}`,
    })
  );
}

export async function findIncidentService(id: number) {
  return unwrap(
    await HttpInfrastructure.get<IncidentDetailDto>({ url: IncidentsEndPoints.FIND_ONE(id) })
  );
}

export async function createIncidentService(body: IncidentBodyDto) {
  return unwrap(
    await HttpInfrastructure.post<{ id: number }>({ url: IncidentsEndPoints.CREATE, body })
  );
}

export async function updateIncidentService(id: number, body: IncidentBodyDto) {
  return unwrap(
    await HttpInfrastructure.put<boolean>({ url: IncidentsEndPoints.UPDATE(id), body })
  );
}

export async function changeIncidentStatusService(id: number, status: IncidentStatus) {
  return unwrap(
    await HttpInfrastructure.post<boolean>({
      url: IncidentsEndPoints.STATUS(id),
      body: { status },
    })
  );
}

export async function removeIncidentService(id: number) {
  return unwrap(await HttpInfrastructure.delete<boolean>({ url: IncidentsEndPoints.REMOVE(id) }));
}

export async function commentIncidentService(id: number, body: string) {
  return unwrap(
    await HttpInfrastructure.post<{ id: number }>({
      url: IncidentsEndPoints.COMMENT(id),
      body: { body },
    })
  );
}
