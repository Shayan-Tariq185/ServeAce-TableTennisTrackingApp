import type { Match } from '@/types/match';

export type HeadToHeadStats = {
  matchesPlayed: number;
  myWins: number;
  theirWins: number;
  winPercentage: number;
  /** Positive = current win streak vs this opponent, negative = loss streak, 0 = none yet. */
  currentStreak: number;
  lastMatch: Match | null;
  /** The match where the winner had the largest set-score margin. */
  largestVictory: { match: Match; mySetsWon: number; theirSetsWon: number } | null;
  longestMatch: Match | null;
};

/**
 * Computes head-to-head stats between the current user and one opponent,
 * given only the completed matches between them (already filtered by the
 * caller). All derived purely from real match rows — no estimation.
 */
export function computeHeadToHead(
  matches: Match[],
  myId: string,
  setsWonByMatch: Map<string, { p1SetsWon: number; p2SetsWon: number }>
): HeadToHeadStats {
  const completed = matches
    .filter((m) => m.status === 'completed')
    .sort((a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime());

  const myWins = completed.filter((m) => m.winner_id === myId).length;
  const theirWins = completed.length - myWins;
  const winPercentage = completed.length > 0 ? Math.round((myWins / completed.length) * 100) : 0;

  // Streak vs this specific opponent only — walk backwards from the most
  // recent match until the result flips.
  let currentStreak = 0;
  for (let i = completed.length - 1; i >= 0; i--) {
    const won = completed[i].winner_id === myId;
    if (currentStreak === 0) {
      currentStreak = won ? 1 : -1;
    } else if ((currentStreak > 0 && won) || (currentStreak < 0 && !won)) {
      currentStreak += won ? 1 : -1;
    } else {
      break;
    }
  }

  const lastMatch = completed.length > 0 ? completed[completed.length - 1] : null;

  let largestVictory: HeadToHeadStats['largestVictory'] = null;
  let largestMargin = -1;
  for (const match of completed) {
    const setsInfo = setsWonByMatch.get(match.id);
    if (!setsInfo) continue;

    // Translate the match's generic player1/player2 set counts into
    // "my sets" vs "their sets", based on which slot I'm in for THIS match
    // (I might be player1 in one match and player2 in another).
    const iAmPlayer1 = match.player1_id === myId;
    const mySetsWon = iAmPlayer1 ? setsInfo.p1SetsWon : setsInfo.p2SetsWon;
    const theirSetsWon = iAmPlayer1 ? setsInfo.p2SetsWon : setsInfo.p1SetsWon;

    const margin = Math.abs(mySetsWon - theirSetsWon);
    if (margin > largestMargin) {
      largestMargin = margin;
      largestVictory = { match, mySetsWon, theirSetsWon };
    }
  }

  let longestMatch: Match | null = null;
  let longestDuration = -1;
  for (const match of completed) {
    if (match.duration_seconds && match.duration_seconds > longestDuration) {
      longestDuration = match.duration_seconds;
      longestMatch = match;
    }
  }

  return {
    matchesPlayed: completed.length,
    myWins,
    theirWins,
    winPercentage,
    currentStreak,
    lastMatch,
    largestVictory,
    longestMatch,
  };
}
