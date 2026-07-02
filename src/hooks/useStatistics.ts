import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { fetchPlayerMatches, fetchProfileNamesByIds } from '@/lib/matches';
import {
  averageMatchDuration,
  buildMonthlyActivity,
  buildRatingHistory,
  buildRecordsByFormat,
  findEasiestAndHardestOpponents,
} from '@/lib/statistics';

export function useStatistics() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['statistics', user?.id],
    queryFn: async () => {
      const matches = await fetchPlayerMatches(user!.id);

      const opponentIds = Array.from(
        new Set(matches.map((m) => (m.player1_id === user!.id ? m.player2_id : m.player1_id)))
      );
      const opponentNames = await fetchProfileNamesByIds(opponentIds);

      return {
        ratingHistory: buildRatingHistory(matches, user!.id),
        monthlyActivity: buildMonthlyActivity(matches),
        recordsByFormat: buildRecordsByFormat(matches, user!.id),
        ...findEasiestAndHardestOpponents(matches, user!.id, opponentNames),
        averageMatchDurationSeconds: averageMatchDuration(matches),
        totalCompletedMatches: matches.filter((m) => m.status === 'completed').length,
      };
    },
    enabled: !!user,
  });
}
