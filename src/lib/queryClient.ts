import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30s — dashboard/leaderboard data doesn't need to be instant-stale
      retry: 2,
    },
  },
});
