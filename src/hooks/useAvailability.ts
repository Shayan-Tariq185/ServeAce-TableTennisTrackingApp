import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import {
  clearAvailability,
  fetchAvailableCommunityMembers,
  setAvailability,
} from '@/lib/availability';
import { useProfile } from '@/hooks/useProfile';

/**
 * Fetches available members of the current user's community.
 * Availability now broadcasts to the whole community — not just
 * manually-added connections.
 */
export function useAvailableCommunityMembers() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const communityId = profile?.community_id ?? null;

  return useQuery({
    queryKey: ['availableCommunityMembers', communityId],
    queryFn: () => fetchAvailableCommunityMembers(communityId!, user!.id),
    enabled: !!user && !!communityId,
    staleTime: 1000 * 10, // availability is time-sensitive, refetch eagerly
  });
}

export function useSetAvailability() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (durationMinutes: number) => setAvailability(user!.id, durationMinutes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['availableCommunityMembers'] });
    },
  });
}

export function useClearAvailability() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clearAvailability(user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['availableCommunityMembers'] });
    },
  });
}
