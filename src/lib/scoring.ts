import type { MatchFormat } from '@/types/match';
import { SETS_TO_WIN } from '@/types/match';

const POINTS_TO_WIN_SET = 11;
const MIN_WIN_MARGIN = 2;

/** True once either player has won the current set outright. */
export function isSetComplete(player1Score: number, player2Score: number): boolean {
  const leader = Math.max(player1Score, player2Score);
  const margin = Math.abs(player1Score - player2Score);
  return leader >= POINTS_TO_WIN_SET && margin >= MIN_WIN_MARGIN;
}

export function getSetWinner(player1Score: number, player2Score: number): 1 | 2 | null {
  if (!isSetComplete(player1Score, player2Score)) return null;
  return player1Score > player2Score ? 1 : 2;
}

/**
 * Table tennis serve rotation: every 2 points normally, but every single
 * point once the set reaches deuce (10-10 or higher). `server` is whichever
 * player (1 or 2) serves NEXT, given the score *after* the point just
 * scored and who served the point that was just played.
 */
export function getNextServer(
  player1Score: number,
  player2Score: number,
  currentServer: 1 | 2
): 1 | 2 {
  const totalPoints = player1Score + player2Score;
  const isDeuce = player1Score >= 10 && player2Score >= 10;

  if (isDeuce) {
    // Every point switches server during deuce.
    return currentServer === 1 ? 2 : 1;
  }

  // Outside deuce, serve switches every 2 points. totalPoints is the count
  // AFTER the point that was just scored, so a switch happens when
  // totalPoints is odd (1st point served by A, after it totalPoints=1 →
  // still A's serve for point 2; after point 2, totalPoints=2 → switch).
  return totalPoints % 2 === 0 ? (currentServer === 1 ? 2 : 1) : currentServer;
}

/** How many sets each player has won, given a list of completed sets. */
export function countSetsWon(
  sets: { winner_id: string | null; player1_score: number; player2_score: number }[],
  player1Id: string
) {
  let player1Sets = 0;
  let player2Sets = 0;
  for (const set of sets) {
    if (set.winner_id === player1Id) player1Sets += 1;
    else if (set.winner_id) player2Sets += 1;
  }
  return { player1Sets, player2Sets };
}

/** True once a player has won enough sets to win the whole match. */
export function isMatchComplete(
  player1Sets: number,
  player2Sets: number,
  format: MatchFormat
): boolean {
  const needed = SETS_TO_WIN[format];
  return player1Sets >= needed || player2Sets >= needed;
}

export function getMatchWinner(
  player1Sets: number,
  player2Sets: number,
  format: MatchFormat
): 1 | 2 | null {
  if (!isMatchComplete(player1Sets, player2Sets, format)) return null;
  return player1Sets > player2Sets ? 1 : 2;
}
