import type { MatchSet } from '@/types/match';

/**
 * A simple, transparent 0-100 "Performance Rating" for the post-match
 * summary. There's no industry-standard formula for this (no AI, no
 * external benchmark) — this is a deliberately simple, explainable score
 * built only from data we actually record:
 *
 *   - Win/loss is the dominant factor (60 base for a win, 30 for a loss)
 *   - Set margin adds a bonus/penalty for how decisively the match was
 *     won or lost — this is the only modifier, since per-point shot-type
 *     tracking (forehand winner, smash, etc.) was removed in favor of a
 *     simpler tap-to-score flow with no point-type detail.
 *
 * This is intentionally simple and explainable rather than trying to
 * imitate a "real" sports analytics rating — there's nothing authoritative
 * to benchmark against here.
 */

const WIN_BASE = 65;
const LOSS_BASE = 35;
const MAX_SET_MARGIN_BONUS = 20;

export function calculatePerformanceRating(
  won: boolean,
  sets: MatchSet[],
  playerId: string,
  opponentId: string
): number {
  const base = won ? WIN_BASE : LOSS_BASE;

  const playerSetsWon = sets.filter((s) => s.winner_id === playerId).length;
  const opponentSetsWon = sets.filter((s) => s.winner_id === opponentId).length;
  const totalSets = playerSetsWon + opponentSetsWon;
  const setMargin = totalSets > 0 ? (playerSetsWon - opponentSetsWon) / totalSets : 0;
  // setMargin ranges from -1 (lost every set) to 1 (won every set).
  const marginBonus = setMargin * MAX_SET_MARGIN_BONUS;

  const rawScore = base + marginBonus;
  return Math.round(Math.min(100, Math.max(0, rawScore)));
}
