import { supabase } from '@/lib/supabase';
import type {
  Match,
  MatchFormat,
  MatchPoint,
  MatchSet,
  MatchWithProfiles,
  PointType,
} from '@/types/match';
import type { Profile } from '@/types/profile';

export class MatchError extends Error {}

export async function createMatch(
  player1Id: string,
  player2Id: string,
  format: MatchFormat,
  isPrivate = false
): Promise<string> {
  const { data, error } = await supabase
    .from('matches')
    .insert({
      player1_id: player1Id,
      player2_id: player2Id,
      format,
      is_private: isPrivate,
    })
    .select('id')
    .single();

  if (error) throw new MatchError(error.message);
  return data.id;
}

export async function fetchMatch(matchId: string): Promise<MatchWithProfiles> {
  const { data, error } = await supabase
    .from('matches')
    .select(
      `
      *,
      player1:profiles!matches_player1_id_fkey(*),
      player2:profiles!matches_player2_id_fkey(*)
    `
    )
    .eq('id', matchId)
    .single();

  if (error) throw new MatchError(error.message);
  return {
    ...data,
    player1: data.player1 as unknown as Profile,
    player2: data.player2 as unknown as Profile,
  };
}

export async function fetchMatchSets(matchId: string): Promise<MatchSet[]> {
  const { data, error } = await supabase
    .from('match_sets')
    .select('*')
    .eq('match_id', matchId)
    .order('set_number', { ascending: true });

  if (error) throw new MatchError(error.message);
  return data ?? [];
}

/** Fetches just id + full_name for a set of profile IDs — used to label
 * opponents in statistics without pulling each one's full profile. */
export async function fetchProfileNamesByIds(ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();

  const { data, error } = await supabase.from('profiles').select('id, full_name').in('id', ids);

  if (error) throw new MatchError(error.message);
  return new Map((data ?? []).map((row) => [row.id, row.full_name]));
}

/** All of a player's matches (any opponent), used for personal statistics. */
export async function fetchPlayerMatches(playerId: string): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`)
    .order('started_at', { ascending: true });

  if (error) throw new MatchError(error.message);
  return data ?? [];
}

export async function fetchMatchesBetween(player1Id: string, player2Id: string): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .or(
      `and(player1_id.eq.${player1Id},player2_id.eq.${player2Id}),and(player1_id.eq.${player2Id},player2_id.eq.${player1Id})`
    )
    .order('started_at', { ascending: true });

  if (error) throw new MatchError(error.message);
  return data ?? [];
}

/**
 * For a batch of matches, computes how many sets each player won — used by
 * the "largest victory" head-to-head stat. Takes the full Match objects
 * (not just IDs) since we need each match's player1_id/player2_id to know
 * which slot a set's winner_id corresponds to.
 */
export async function fetchSetsWonByMatch(
  matches: Match[]
): Promise<Map<string, { p1SetsWon: number; p2SetsWon: number }>> {
  if (matches.length === 0) return new Map();

  const matchIds = matches.map((m) => m.id);
  const { data, error } = await supabase
    .from('match_sets')
    .select('match_id, winner_id')
    .in('match_id', matchIds);

  if (error) throw new MatchError(error.message);

  const matchById = new Map(matches.map((m) => [m.id, m]));
  const result = new Map<string, { p1SetsWon: number; p2SetsWon: number }>();

  for (const row of data ?? []) {
    const match = matchById.get(row.match_id);
    if (!match) continue;

    const existing = result.get(row.match_id) ?? { p1SetsWon: 0, p2SetsWon: 0 };
    if (row.winner_id === match.player1_id) {
      existing.p1SetsWon += 1;
    } else if (row.winner_id === match.player2_id) {
      existing.p2SetsWon += 1;
    }
    result.set(row.match_id, existing);
  }

  return result;
}

export async function fetchMatchPoints(matchId: string): Promise<MatchPoint[]> {
  // match_points is scoped by set_id, not match_id directly. Rather than
  // relying on PostgREST's nested embed-filter syntax (e.g.
  // `match_sets!inner(match_id)` as a filter target, which is more
  // failure-prone and harder to verify), we fetch this match's set IDs
  // first, then query points for those sets directly — two round trips,
  // but each one is a plain, predictable query.
  const sets = await fetchMatchSets(matchId);
  if (sets.length === 0) return [];

  const { data, error } = await supabase
    .from('match_points')
    .select('*')
    .in(
      'set_id',
      sets.map((s) => s.id)
    );

  if (error) throw new MatchError(error.message);
  return data ?? [];
}

/** Creates the next set row for a match (set_number is 1-indexed). */
export async function createSet(matchId: string, setNumber: number): Promise<string> {
  const { data, error } = await supabase
    .from('match_sets')
    .insert({ match_id: matchId, set_number: setNumber })
    .select('id')
    .single();

  if (error) throw new MatchError(error.message);
  return data.id;
}

export async function updateSetScore(
  setId: string,
  player1Score: number,
  player2Score: number,
  winnerId?: string
) {
  const { error } = await supabase
    .from('match_sets')
    .update({
      player1_score: player1Score,
      player2_score: player2Score,
      winner_id: winnerId ?? null,
    })
    .eq('id', setId);

  if (error) throw new MatchError(error.message);
}

export async function recordPoint(
  setId: string,
  scoredBy: string,
  pointNumber: number,
  pointType?: PointType
) {
  const { error } = await supabase.from('match_points').insert({
    set_id: setId,
    scored_by: scoredBy,
    point_number: pointNumber,
    point_type: pointType ?? null,
  });

  if (error) throw new MatchError(error.message);
}

/**
 * Finalizes the match: calls the complete_match Postgres function, which
 * updates Elo ratings, win/loss counts, and streaks for both players in a
 * single transaction. See migration 003 for the actual Elo logic.
 */
export async function completeMatch(
  matchId: string,
  winnerId: string,
  player1Score: number,
  player2Score: number,
  durationSeconds: number
) {
  const { error } = await supabase.rpc('complete_match', {
    p_match_id: matchId,
    p_winner_id: winnerId,
    p_player1_score: player1Score,
    p_player2_score: player2Score,
    p_duration_seconds: durationSeconds,
  });

  if (error) throw new MatchError(error.message);
}

export async function abandonMatch(matchId: string) {
  const { error } = await supabase
    .from('matches')
    .update({ status: 'abandoned', ended_at: new Date().toISOString() })
    .eq('id', matchId);

  if (error) throw new MatchError(error.message);
}
