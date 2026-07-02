-- ============================================================
-- Private Matches
-- Adds is_private boolean to matches. Private matches:
--   - Are visible only to the two players involved (RLS enforced)
--   - Do NOT affect Elo ratings (complete_match checks the flag)
--   - Show in your own match history and stats but nobody else's
-- Run this in your Supabase project's SQL Editor
-- ============================================================

alter table matches add column if not exists is_private boolean not null default false;

-- Drop and recreate the matches select policy to enforce privacy.
-- Old policy: any authenticated user could read any match row.
-- New policy: private matches are only readable by the two players.
drop policy if exists "Players can view their own matches" on matches;

create policy "Players can view matches"
  on matches for select
  to authenticated
  using (
    -- Public matches: visible to everyone
    is_private = false
    or
    -- Private matches: only the two players
    auth.uid() = player1_id
    or
    auth.uid() = player2_id
  );

-- Redefine complete_match to skip Elo update for private matches.
-- This is a CREATE OR REPLACE of the same function, so all existing
-- callers continue to work unchanged — private matches just skip the
-- Elo calculation and profile stat updates.
create or replace function complete_match(
  p_match_id uuid,
  p_winner_id uuid,
  p_player1_score int,
  p_player2_score int,
  p_duration_seconds int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match matches;
  v_p1_elo int;
  v_p2_elo int;
  v_expected_p1 numeric;
  v_expected_p2 numeric;
  v_score_p1 numeric;
  v_score_p2 numeric;
  v_new_p1_elo int;
  v_new_p2_elo int;
  k_factor constant int := 32;
begin
  select * into v_match from matches where id = p_match_id;

  if v_match is null then
    raise exception 'Match not found';
  end if;

  if v_match.status = 'completed' then
    raise exception 'Match already completed';
  end if;

  -- Always mark the match as completed with timing info
  update matches set
    status = 'completed',
    winner_id = p_winner_id,
    ended_at = now(),
    duration_seconds = p_duration_seconds
  where id = p_match_id;

  -- Private matches: skip Elo and profile stat updates entirely.
  -- The match is recorded for personal history only.
  if v_match.is_private then
    return;
  end if;

  -- Public match: compute and apply Elo changes
  select elo_rating into v_p1_elo from profiles where id = v_match.player1_id;
  select elo_rating into v_p2_elo from profiles where id = v_match.player2_id;

  v_expected_p1 := 1.0 / (1.0 + power(10, (v_p2_elo - v_p1_elo) / 400.0));
  v_expected_p2 := 1.0 / (1.0 + power(10, (v_p1_elo - v_p2_elo) / 400.0));

  v_score_p1 := case when p_winner_id = v_match.player1_id then 1 else 0 end;
  v_score_p2 := case when p_winner_id = v_match.player2_id then 1 else 0 end;

  v_new_p1_elo := round(v_p1_elo + k_factor * (v_score_p1 - v_expected_p1));
  v_new_p2_elo := round(v_p2_elo + k_factor * (v_score_p2 - v_expected_p2));

  update matches set
    player1_elo_before = v_p1_elo,
    player2_elo_before = v_p2_elo,
    player1_elo_after = v_new_p1_elo,
    player2_elo_after = v_new_p2_elo
  where id = p_match_id;

  update profiles set
    elo_rating = v_new_p1_elo,
    matches_played = matches_played + 1,
    wins = wins + (case when p_winner_id = v_match.player1_id then 1 else 0 end),
    losses = losses + (case when p_winner_id = v_match.player2_id then 1 else 0 end),
    current_streak = case
      when p_winner_id = v_match.player1_id then
        case when current_streak >= 0 then current_streak + 1 else 1 end
      else
        case when current_streak <= 0 then current_streak - 1 else -1 end
    end,
    longest_win_streak = case
      when p_winner_id = v_match.player1_id and current_streak + 1 > longest_win_streak
        then current_streak + 1
      else longest_win_streak
    end,
    updated_at = now()
  where id = v_match.player1_id;

  update profiles set
    elo_rating = v_new_p2_elo,
    matches_played = matches_played + 1,
    wins = wins + (case when p_winner_id = v_match.player2_id then 1 else 0 end),
    losses = losses + (case when p_winner_id = v_match.player1_id then 1 else 0 end),
    current_streak = case
      when p_winner_id = v_match.player2_id then
        case when current_streak >= 0 then current_streak + 1 else 1 end
      else
        case when current_streak <= 0 then current_streak - 1 else -1 end
    end,
    longest_win_streak = case
      when p_winner_id = v_match.player2_id and current_streak + 1 > longest_win_streak
        then current_streak + 1
      else longest_win_streak
    end,
    updated_at = now()
  where id = v_match.player2_id;

  -- Check achievements for both players (public matches only)
  perform check_match_achievements(v_match.player1_id);
  perform check_match_achievements(v_match.player2_id);
  perform check_top_10_achievement(v_match.player1_id);
  perform check_top_10_achievement(v_match.player2_id);
end;
$$;

grant execute on function complete_match(uuid, uuid, int, int, int) to authenticated;
