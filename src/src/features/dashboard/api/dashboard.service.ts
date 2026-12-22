// Constants
import { ErrorApiConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error-api.const';

// Endpoints
import { DashboardEndPoints } from './dashboard.end-points';

// Infrastructures
import { HttpInfrastructure } from '@shared/lib/infrastructure/http.infrastructure';

// Types
import type { DashboardSummaryDto } from '../types';

export async function getDashboardSummaryService() {
  const { data, error } = await HttpInfrastructure.get<DashboardSummaryDto>({
    url: DashboardEndPoints.SUMMARY,
  });
  if (data !== null && data !== undefined) return data;
  throw error || new Error(ErrorApiConst.ERROR_DEFAULT_API.message);
}
