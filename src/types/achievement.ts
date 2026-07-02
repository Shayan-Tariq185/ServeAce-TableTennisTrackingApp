export type AchievementCode =
  | 'first_match'
  | 'first_win'
  | '5_wins'
  | '10_wins'
  | '50_matches'
  | '100_matches'
  | '5_streak'
  | '10_streak'
  | 'top_10';

export type Achievement = {
  id: string;
  code: AchievementCode;
  title: string;
  description: string | null;
  icon: string;
};

export type UnlockedAchievement = {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
};

/** An achievement merged with whether/when the given user unlocked it —
 * what the UI actually wants to render a full grid (locked + unlocked). */
export type AchievementWithStatus = Achievement & {
  isUnlocked: boolean;
  unlockedAt: string | null;
};
