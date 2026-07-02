import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { computeHeadToHead } from '@/lib/headToHead';
import { fetchMatchesBetween, fetchSetsWonByMatch } from '@/lib/matches';

export function useHeadToHead(opponentId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['headToHead', user?.id, opponentId],
    queryFn: async () => {
      const matches = await fetchMatchesBetween(user!.id, opponentId!);
      const setsWonByMatch = await fetchSetsWonByMatch(matches);
      return computeHeadToHead(matches, user!.id, setsWonByMatch);
    },
    enabled: !!user && !!opponentId,
  });
}
