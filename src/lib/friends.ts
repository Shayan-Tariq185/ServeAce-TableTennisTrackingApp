import { supabase } from '@/lib/supabase';
import type { FriendshipStatus, FriendshipWithProfile } from '@/types/social';
import type { Profile } from '@/types/profile';

export class SocialError extends Error {}

/** Searches profiles by username or full name, excluding the current user. */
export async function searchPlayers(query: string, currentUserId: string): Promise<Profile[]> {
  if (query.trim().length < 2) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .neq('id', currentUserId)
    .or(`username.ilike.%${query}%,full_name.ilike.%${query}%`)
    .limit(20);

  if (error) throw new SocialError(error.message);
  return data ?? [];
}

/**
 * Fetches all friendships involving the current user, joined with the
 * *other* person's profile, split by status. A single round trip query
 * since a user can be either `requester_id` or `recipient_id`.
 */
export async function fetchFriendships(userId: string): Promise<FriendshipWithProfile[]> {
  const { data, error } = await supabase
    .from('friendships')
    .select(
      `
      id, requester_id, recipient_id, status, created_at,
      requester:profiles!friendships_requester_id_fkey(*),
      recipient:profiles!friendships_recipient_id_fkey(*)
    `
    )
    .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error) throw new SocialError(error.message);

  return (data ?? []).map((row) => {
    const isRequester = row.requester_id === userId;
    const otherProfile = (isRequester ? row.recipient : row.requester) as unknown as Profile;
    return {
      id: row.id,
      requester_id: row.requester_id,
      recipient_id: row.recipient_id,
      status: row.status as FriendshipStatus,
      created_at: row.created_at,
      otherProfile,
    };
  });
}

export async function sendFriendRequest(requesterId: string, recipientId: string) {
  const { error } = await supabase
    .from('friendships')
    .insert({ requester_id: requesterId, recipient_id: recipientId });

  if (error) {
    if (error.code === '23505') {
      throw new SocialError('A friend request already exists between you two.');
    }
    throw new SocialError(error.message);
  }
}

export async function respondToFriendRequest(
  friendshipId: string,
  response: 'accepted' | 'rejected'
) {
  const { error } = await supabase
    .from('friendships')
    .update({ status: response })
    .eq('id', friendshipId);

  if (error) throw new SocialError(error.message);
}

/** Cancels a pending request you sent, or removes an existing friendship. */
export async function removeFriendship(friendshipId: string) {
  const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
  if (error) throw new SocialError(error.message);
}
