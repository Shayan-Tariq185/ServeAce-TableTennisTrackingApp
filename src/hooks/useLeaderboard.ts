import { useQuery } from '@tanstack/react-query';

import { useProfile } from '@/hooks/useProfile';
import { fetchLeaderboard } from '@/lib/leaderboard';

export function useLeaderboard() {
  const { data: profile } = useProfile();
  const communityId = profile?.community_id ?? null;

  return useQuery({
    queryKey: ['leaderboard', communityId],
    queryFn: () => fetchLeaderboard(communityId),
    // Always run the query so the empty-state is shown correctly
    // (returns [] when communityId is null, which is the "no community" state)
    staleTime: 1000 * 30,
  });
}
