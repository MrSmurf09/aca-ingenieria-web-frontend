// Libraries
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Types
import type { QueryProviderProps } from './query.provider.type';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
    },
  },
});

export const QueryProvider = (props: QueryProviderProps) => {
  const { children } = props;
  // The devtools render nothing outside a development build (the package checks NODE_ENV itself).
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
