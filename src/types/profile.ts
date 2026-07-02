export type RacketType = 'readymade' | 'custom';

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  university_id: string | null;
  department: string | null;
  bio: string | null;
  playing_style: string | null;
  dominant_hand: 'left' | 'right' | null;
  racket_type: RacketType | null;
  racket_name: string | null;
  blade_name: string | null;
  rubber_red_name: string | null;
  rubber_black_name: string | null;

  elo_rating: number;
  community_elo: number;
  community_id: string | null;
  community_joined_at: string | null;
  matches_played: number;
  wins: number;
  losses: number;
  current_streak: number;
  longest_win_streak: number;

  is_available: boolean;
  available_location: string | null;
  available_until: string | null;

  created_at: string;
  updated_at: string;
};
