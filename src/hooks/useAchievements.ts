import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { fetchAchievementsForUser } from '@/lib/achievements';

export function useAchievements(userId?: string) {
  const { user } = useAuth();
  const targetUserId = userId ?? user?.id;

  return useQuery({
    queryKey: ['achievements', targetUserId],
    queryFn: () => fetchAchievementsForUser(targetUserId!),
    enabled: !!targetUserId,
  });
}
