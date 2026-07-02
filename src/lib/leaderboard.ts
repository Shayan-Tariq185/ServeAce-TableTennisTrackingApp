import { supabase } from '@/lib/supabase';
import { SocialError } from '@/lib/friends';
import type { Profile } from '@/types/profile';

export type LeaderboardEntry = Profile & { rank: number };

/**
 * Fetches all members of a given community ordered by community_elo
 * (descending). Returns an empty array if communityId is null.
 *
 * Uses community_elo (separate from global elo_rating) so leaderboard
 * rankings reflect only matches played within the same community.
 */
export async function fetchLeaderboard(communityId: string | null): Promise<LeaderboardEntry[]> {
  if (!communityId) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('community_id', communityId)
    .order('community_elo', { ascending: false })
    .order('community_joined_at', { ascending: true }); // stable tiebreak

  if (error) throw new SocialError(error.message);

  return (data ?? []).map((profile, index) => ({
    ...profile,
    rank: index + 1,
  }));
}
