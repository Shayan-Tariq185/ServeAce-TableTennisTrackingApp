import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import {
  fetchFriendships,
  removeFriendship,
  respondToFriendRequest,
  searchPlayers,
  sendFriendRequest,
} from '@/lib/friends';

export function useFriendships() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['friendships', user?.id],
    queryFn: () => fetchFriendships(user!.id),
    enabled: !!user,
  });
}

export function usePlayerSearch(query: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['playerSearch', query],
    queryFn: () => searchPlayers(query, user!.id),
    enabled: !!user && query.trim().length >= 2,
  });
}

export function useSendFriendRequest() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recipientId: string) => sendFriendRequest(user!.id, recipientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendships', user?.id] });
    },
  });
}

export function useRespondToFriendRequest() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      friendshipId,
      response,
    }: {
      friendshipId: string;
      response: 'accepted' | 'rejected';
    }) => respondToFriendRequest(friendshipId, response),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendships', user?.id] });
    },
  });
}

export function useRemoveFriendship() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (friendshipId: string) => removeFriendship(friendshipId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendships', user?.id] });
    },
  });
}
