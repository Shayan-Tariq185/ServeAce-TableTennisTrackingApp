import type { Match, MatchFormat } from '@/types/match';

export type RatingHistoryPoint = {
  matchId: string;
  date: string;
  eloAfter: number;
};

export type MonthlyActivityPoint = {
  /** e.g. "Jan", "Feb" */
  label: string;
  matchCount: number;
};

export type FormatRecord = {
  played: number;
  wins: number;
  losses: number;
};

/**
 * Breaks down a player's completed matches by format (Bo1/Bo3/Bo5) into
 * played/won/lost counts for each — built directly from real match rows,
 * each of which already records its own `format`.
 */
export function buildRecordsByFormat(
  matches: Match[],
  playerId: string
): Record<MatchFormat, FormatRecord> {
  const records: Record<MatchFormat, FormatRecord> = {
    bo1: { played: 0, wins: 0, losses: 0 },
    bo3: { played: 0, wins: 0, losses: 0 },
    bo5: { played: 0, wins: 0, losses: 0 },
  };

  for (const match of matches) {
    if (match.status !== 'completed') continue;
    const record = records[match.format];
    record.played += 1;
    if (match.winner_id === playerId) {
      record.wins += 1;
    } else {
      record.losses += 1;
    }
  }

  return records;
}

export type OpponentRecord = {
  opponentId: string;
  opponentName: string;
  wins: number;
  losses: number;
  winRate: number;
};

const MIN_GAMES_FOR_OPPONENT_RANKING = 3;

/** Builds the Elo-over-time series from a player's completed matches, in
 * chronological order. Each point is the player's Elo immediately AFTER
 * that match — using the stored elo_before/elo_after snapshots rather than
 * recalculating, since those are the actual historical values. */
export function buildRatingHistory(matches: Match[], playerId: string): RatingHistoryPoint[] {
  return matches
    .filter((m) => m.status === 'completed' && m.ended_at)
    .sort((a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime())
    .map((m) => {
      const isPlayer1 = m.player1_id === playerId;
      const eloAfter = isPlayer1 ? m.player1_elo_after : m.player2_elo_after;
      return {
        matchId: m.id,
        date: m.ended_at!,
        eloAfter: eloAfter ?? 1200,
      };
    });
}

/** Matches played per month, for the last `monthCount` months including
 * the current one, oldest first. Months with zero matches are included
 * (as 0), not skipped — so the chart shows real gaps, not a misleadingly
 * compressed timeline. */
export function buildMonthlyActivity(matches: Match[], monthCount = 6): MonthlyActivityPoint[] {
  const now = new Date();
  const months: { year: number; month: number; label: string }[] = [];

  for (let i = monthCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: d.toLocaleDateString(undefined, { month: 'short' }),
    });
  }

  const completed = matches.filter((m) => m.status === 'completed');

  return months.map(({ year, month, label }) => {
    const matchCount = completed.filter((m) => {
      const started = new Date(m.started_at);
      return started.getFullYear() === year && started.getMonth() === month;
    }).length;
    return { label, matchCount };
  });
}

/**
 * Groups completed matches by opponent and computes win rate per opponent,
 * then returns the easiest (highest win rate) and hardest (lowest win
 * rate) — only considering opponents played at least
 * MIN_GAMES_FOR_OPPONENT_RANKING times, so a single lucky/unlucky match
 * doesn't look like a 100%/0% record.
 */
export function findEasiestAndHardestOpponents(
  matches: Match[],
  playerId: string,
  opponentNames: Map<string, string>
): { easiest: OpponentRecord | null; hardest: OpponentRecord | null } {
  const recordByOpponent = new Map<string, { wins: number; losses: number }>();

  for (const match of matches) {
    if (match.status !== 'completed') continue;
    const opponentId = match.player1_id === playerId ? match.player2_id : match.player1_id;
    const won = match.winner_id === playerId;

    const existing = recordByOpponent.get(opponentId) ?? { wins: 0, losses: 0 };
    if (won) existing.wins += 1;
    else existing.losses += 1;
    recordByOpponent.set(opponentId, existing);
  }

  const qualifyingRecords: OpponentRecord[] = [];
  for (const [opponentId, record] of recordByOpponent) {
    const totalGames = record.wins + record.losses;
    if (totalGames < MIN_GAMES_FOR_OPPONENT_RANKING) continue;
    qualifyingRecords.push({
      opponentId,
      opponentName: opponentNames.get(opponentId) ?? 'Unknown Player',
      wins: record.wins,
      losses: record.losses,
      winRate: Math.round((record.wins / totalGames) * 100),
    });
  }

  if (qualifyingRecords.length === 0) {
    return { easiest: null, hardest: null };
  }

  const sorted = [...qualifyingRecords].sort((a, b) => b.winRate - a.winRate);
  return {
    easiest: sorted[0],
    hardest: sorted[sorted.length - 1],
  };
}

/** Average match duration, in seconds, across completed matches with a
 * recorded duration. Returns null if no matches have duration data. */
export function averageMatchDuration(matches: Match[]): number | null {
  const durations = matches
    .filter((m) => m.status === 'completed' && m.duration_seconds)
    .map((m) => m.duration_seconds!);

  if (durations.length === 0) return null;
  return Math.round(durations.reduce((sum, d) => sum + d, 0) / durations.length);
}
