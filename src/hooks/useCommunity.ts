import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import {
  createCommunity,
  fetchCommunity,
  fetchCommunityMemberCount,
  fetchCommunityMembers,
  joinCommunity,
  leaveCommunity,
} from '@/lib/community';
import { useProfile } from '@/hooks/useProfile';

/** Fetches the current user's community details (null if not in one). */
export function useCommunity() {
  const { data: profile } = useProfile();
  const communityId = profile?.community_id ?? null;

  return useQuery({
    queryKey: ['community', communityId],
    queryFn: () => fetchCommunity(communityId!),
    enabled: !!communityId,
  });
}

export function useCommunityMemberCount(communityId: string | null) {
  return useQuery({
    queryKey: ['communityMemberCount', communityId],
    queryFn: () => fetchCommunityMemberCount(communityId!),
    enabled: !!communityId,
  });
}

/**
 * Fetches all community members except the current user.
 * Used for Quick Match — no friend request needed within a community.
 */
export function useCommunityMembers() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const communityId = profile?.community_id ?? null;

  return useQuery({
    queryKey: ['communityMembers', communityId],
    queryFn: () => fetchCommunityMembers(communityId!, user!.id),
    enabled: !!communityId && !!user,
  });
}

export function useJoinCommunity() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteCode: string) => joinCommunity(inviteCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['community'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}

export function useCreateCommunity() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => createCommunity(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['community'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}

export function useLeaveCommunity() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: leaveCommunity,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['community'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}
