import { supabase } from '@/lib/supabase';
import { MatchError } from '@/lib/matches';
import type { MatchWithProfiles } from '@/types/match';

/**
 * Fetches a player's completed match history (most recent first), with
 * both players' profiles attached — what the Match History list screen
 * needs to show opponent name, result, and score at a glance.
 */
export async function fetchMatchHistory(playerId: string): Promise<MatchWithProfiles[]> {
  const { data, error } = await supabase
    .from('matches')
    .select(
      `
      *,
      player1:profiles!matches_player1_id_fkey(*),
      player2:profiles!matches_player2_id_fkey(*)
    `
    )
    .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`)
    .eq('status', 'completed')
    .order('ended_at', { ascending: false });

  if (error) throw new MatchError(error.message);

  return (data ?? []).map((row) => ({
    ...row,
    player1: row.player1,
    player2: row.player2,
  })) as MatchWithProfiles[];
}
