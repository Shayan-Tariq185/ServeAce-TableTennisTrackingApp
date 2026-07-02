import type { Profile } from '@/types/profile';

export type MatchFormat = 'bo1' | 'bo3' | 'bo5';
export type MatchStatus = 'in_progress' | 'completed' | 'abandoned';

export type Match = {
  id: string;
  is_private: boolean;
  player1_id: string;
  player2_id: string;
  winner_id: string | null;
  format: MatchFormat;
  status: MatchStatus;
  player1_elo_before: number | null;
  player2_elo_before: number | null;
  player1_elo_after: number | null;
  player2_elo_after: number | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
};

export type MatchWithProfiles = Match & {
  player1: Profile;
  player2: Profile;
};

export type MatchSet = {
  id: string;
  match_id: string;
  set_number: number;
  player1_score: number;
  player2_score: number;
  winner_id: string | null;
  created_at: string;
};

export type PointType =
  | 'forehand_winner'
  | 'backhand_winner'
  | 'smash'
  | 'loop'
  | 'push'
  | 'serve_ace'
  | 'opponent_error'
  | 'net_error'
  | 'edge_ball'
  | 'skip';

export type MatchPoint = {
  id: string;
  set_id: string;
  scored_by: string | null;
  point_type: PointType | null;
  point_number: number;
  created_at: string;
};

/** How many sets are needed to WIN the match outright for a given format. */
export const SETS_TO_WIN: Record<MatchFormat, number> = {
  bo1: 1,
  bo3: 2,
  bo5: 3,
};

export const MATCH_FORMAT_LABELS: Record<MatchFormat, string> = {
  bo1: 'Single Match',
  bo3: 'Best of 3',
  bo5: 'Best of 5',
};
