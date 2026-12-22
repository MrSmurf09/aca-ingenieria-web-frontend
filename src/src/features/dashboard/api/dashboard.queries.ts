// Libraries
import { useQuery } from '@tanstack/react-query';

// Services
import { getDashboardSummaryService } from './dashboard.service';

const THIRTY_SECONDS = 30 * 1000;
const ONE_MINUTE = 60 * 1000;

// The gate and the residents change the same data all day, so it is refreshed every minute and when the tab is
// shown again (no real time).
export function useDashboardSummaryQuery() {
  return useQuery({
    queryKey: ['dashboard', 'summary'] as const,
    queryFn: async () => getDashboardSummaryService(),
    staleTime: THIRTY_SECONDS,
    refetchInterval: ONE_MINUTE,
    refetchOnWindowFocus: true,
  });
}
