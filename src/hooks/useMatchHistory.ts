import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { fetchMatchHistory } from '@/lib/matchHistory';
import { fetchSetsWonByMatch } from '@/lib/matches';

export function useMatchHistory() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['matchHistory', user?.id],
    queryFn: async () => {
      const matches = await fetchMatchHistory(user!.id);
      const setsWonByMatch = await fetchSetsWonByMatch(matches);
      return matches.map((match) => ({
        match,
        setsWon: setsWonByMatch.get(match.id) ?? { p1SetsWon: 0, p2SetsWon: 0 },
      }));
    },
    enabled: !!user,
  });
}
