// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { LogsEndPoints } from './logs.end-points';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Types
import type {
  ActivityListQuery,
  ErrorListQuery,
  LogDetailDto,
  LogErrorDetailDto,
  LogErrorItemDto,
  LogItemDto,
  LogListQuery,
  LogPageDto,
} from '../types';

// Every call answers its data or throws the API error, so React Query can tell them apart.
function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (data !== null && data !== undefined) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}

// Only what the user filled in goes into the URL.
function toParams(base: LogListQuery, extra: Record<string, string | undefined>): string {
  const query = new URLSearchParams({ page: String(base.page), limit: String(base.limit) });
  if (base.search.trim()) query.set('search', base.search.trim());
  if (base.from) query.set('from', base.from);
  if (base.to) query.set('to', base.to);
  Object.entries(extra).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  return query.toString();
}

export async function listActivityService(query: ActivityListQuery) {
  const { module, result, method } = query;
  return unwrap(
    await HttpInfrastructure.get<LogPageDto<LogItemDto>>({
      url: `${LogsEndPoints.LIST}?${toParams(query, { module, result, method })}`,
    })
  );
}

export async function listLogModulesService() {
  return unwrap(await HttpInfrastructure.get<string[]>({ url: LogsEndPoints.MODULES }));
}

export async function findActivityService(id: number) {
  return unwrap(await HttpInfrastructure.get<LogDetailDto>({ url: LogsEndPoints.FIND_ONE(id) }));
}

export async function listErrorsService(query: ErrorListQuery) {
  const { level, errorCode } = query;
  return unwrap(
    await HttpInfrastructure.get<LogPageDto<LogErrorItemDto>>({
      url: `${LogsEndPoints.ERRORS}?${toParams(query, { level, errorCode })}`,
    })
  );
}

export async function findErrorService(id: number) {
  return unwrap(
    await HttpInfrastructure.get<LogErrorDetailDto>({ url: LogsEndPoints.FIND_ONE_ERROR(id) })
  );
}
