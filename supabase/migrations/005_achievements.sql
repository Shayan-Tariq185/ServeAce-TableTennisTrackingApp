-- ============================================================
-- Phase 10: Achievements
-- Run this in your Supabase project's SQL Editor
-- ============================================================

-- ============================================
-- ACHIEVEMENTS (catalog)
-- ============================================
create table achievements (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  description text,
  icon text not null
);

-- Public reference data — anyone logged in can see the full catalog
-- (needed to show locked achievements, not just unlocked ones).
alter table achievements enable row level security;

create policy "Achievements catalog is viewable by authenticated users"
  on achievements for select
  to authenticated
  using (true);

grant select on achievements to authenticated;

-- Seed the catalog. "University Champion" deliberately omitted for now —
-- see Phase 10 planning notes; its definition is ambiguous without a real
-- season/term concept, which doesn't exist yet with a single university.
insert into achievements (code, title, description, icon) values
  ('first_match', 'First Match', 'Played your first match', 'tennisball'),
  ('first_win', 'First Win', 'Won your first match', 'trophy'),
  ('5_wins', '5 Wins', 'Won 5 matches', 'medal'),
  ('10_wins', '10 Wins', 'Won 10 matches', 'medal'),
  ('50_matches', '50 Matches', 'Played 50 matches', 'flame'),
  ('100_matches', '100 Matches', 'Played 100 matches', 'flame'),
  ('5_streak', '5 Match Streak', 'Won 5 matches in a row', 'flash'),
  ('10_streak', '10 Match Streak', 'Won 10 matches in a row', 'flash'),
  ('top_10', 'Top 10 Player', 'Reached the top 10 on the leaderboard', 'star');

-- ============================================
-- USER ACHIEVEMENTS (unlocks)
-- ============================================
create table user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  achievement_id uuid references achievements(id) not null,
  unlocked_at timestamptz default now(),
  unique (user_id, achievement_id)
);

create index user_achievements_user_idx on user_achievements (user_id);

alter table user_achievements enable row level security;

-- Anyone can see anyone's unlocked achievements (consistent with profiles
-- being public — this is a social/leaderboard app, not a private one).
create policy "User achievements are viewable by authenticated users"
  on user_achievements for select
  to authenticated
  using (true);

grant select on user_achievements to authenticated;
-- No insert/update/delete grant for authenticated/anon — unlocks are only
-- ever created by the security-definer function below, never directly by
-- client code, so a user can't fake-unlock achievements for themselves.

-- ============================================
-- Achievement notification type
-- ============================================
alter table notifications drop constraint if exists notifications_type_check;
alter table notifications add constraint notifications_type_check
  check (type in ('friend_request', 'friend_request_accepted', 'achievement_unlocked'));

-- ============================================
-- Auto-unlock function (per-player achievements only)
-- ============================================
-- Checks the achievements that can be determined purely from one player's
-- own profile stats (matches_played, wins, longest_win_streak). This does
-- NOT include "Top 10 Player", which depends on every player's Elo and is
-- checked separately — see check_top_10_achievement below, called from the
-- leaderboard query path instead of match completion.
--
-- security definer so it can insert into user_achievements (which has no
-- direct insert grant for authenticated, by design — see above) and
-- notifications (same reasoning as the Phase 5 friend/challenge triggers).
create or replace function check_match_achievements(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile profiles;
  v_achievement_id uuid;
  v_code text;
  v_newly_inserted_id uuid;
begin
  select * into v_profile from profiles where id = p_user_id;
  if v_profile is null then
    return;
  end if;

  -- Determine which codes now qualify, based on current profile stats.
  for v_code in
    select code from (values
      ('first_match'),
      ('first_win'),
      ('5_wins'),
      ('10_wins'),
      ('50_matches'),
      ('100_matches'),
      ('5_streak'),
      ('10_streak')
    ) as candidates(code)
    where
      (code = 'first_match' and v_profile.matches_played >= 1)
      or (code = 'first_win' and v_profile.wins >= 1)
      or (code = '5_wins' and v_profile.wins >= 5)
      or (code = '10_wins' and v_profile.wins >= 10)
      or (code = '50_matches' and v_profile.matches_played >= 50)
      or (code = '100_matches' and v_profile.matches_played >= 100)
      or (code = '5_streak' and v_profile.longest_win_streak >= 5)
      or (code = '10_streak' and v_profile.longest_win_streak >= 10)
  loop
    select id into v_achievement_id from achievements where code = v_code;
    if v_achievement_id is not null then
      -- INSERT ... ON CONFLICT DO NOTHING RETURNING id: if a row comes
      -- back, this was a genuinely new unlock just now. If the achievement
      -- was already unlocked, ON CONFLICT skips the insert and RETURNING
      -- yields nothing — a clean, race-condition-safe way to tell "was
      -- this new" without a fragile time-window guess.
      insert into user_achievements (user_id, achievement_id)
      values (p_user_id, v_achievement_id)
      on conflict (user_id, achievement_id) do nothing
      returning id into v_newly_inserted_id;

      if v_newly_inserted_id is not null then
        insert into notifications (user_id, type, payload)
        values (
          p_user_id,
          'achievement_unlocked',
          jsonb_build_object('achievement_id', v_achievement_id)
        );
      end if;
    end if;
  end loop;
end;
$$;

grant execute on function check_match_achievements(uuid) to authenticated;

-- ============================================
-- Top 10 Player check (separate — needs leaderboard-wide context)
-- ============================================
create or replace function check_top_10_achievement(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rank int;
  v_achievement_id uuid;
  v_newly_inserted_id uuid;
begin
  select rank into v_rank from (
    select id, rank() over (order by elo_rating desc, created_at asc) as rank
    from profiles
  ) ranked
  where ranked.id = p_user_id;

  if v_rank is null or v_rank > 10 then
    return;
  end if;

  select id into v_achievement_id from achievements where code = 'top_10';
  if v_achievement_id is null then
    return;
  end if;

  insert into user_achievements (user_id, achievement_id)
  values (p_user_id, v_achievement_id)
  on conflict (user_id, achievement_id) do nothing
  returning id into v_newly_inserted_id;

  if v_newly_inserted_id is not null then
    insert into notifications (user_id, type, payload)
    values (
      p_user_id,
      'achievement_unlocked',
      jsonb_build_object('achievement_id', v_achievement_id)
    );
  end if;
end;
$$;

grant execute on function check_top_10_achievement(uuid) to authenticated;

-- ============================================
-- IMPORTANT — run this part too if you already ran an older version of
-- migration 003 (i.e. you already have complete_match without
-- achievement checks in your live database). This redefines it with the
-- exact same Elo/stats logic as before, plus the new achievement-check
-- calls at the end. If you're setting up fresh and running 003 from its
-- current (already-updated) file before this one, you can skip this block
-- — it would just redefine complete_match identically to what 003 already
-- created.
-- ============================================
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

  select elo_rating into v_p1_elo from profiles where id = v_match.player1_id;
  select elo_rating into v_p2_elo from profiles where id = v_match.player2_id;

  v_expected_p1 := 1.0 / (1.0 + power(10, (v_p2_elo - v_p1_elo) / 400.0));
  v_expected_p2 := 1.0 / (1.0 + power(10, (v_p1_elo - v_p2_elo) / 400.0));

  v_score_p1 := case when p_winner_id = v_match.player1_id then 1 else 0 end;
  v_score_p2 := case when p_winner_id = v_match.player2_id then 1 else 0 end;

  v_new_p1_elo := round(v_p1_elo + k_factor * (v_score_p1 - v_expected_p1));
  v_new_p2_elo := round(v_p2_elo + k_factor * (v_score_p2 - v_expected_p2));

  update matches set
    status = 'completed',
    winner_id = p_winner_id,
    player1_elo_before = v_p1_elo,
    player2_elo_before = v_p2_elo,
    player1_elo_after = v_new_p1_elo,
    player2_elo_after = v_new_p2_elo,
    ended_at = now(),
    duration_seconds = p_duration_seconds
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

  perform check_match_achievements(v_match.player1_id);
  perform check_match_achievements(v_match.player2_id);
  perform check_top_10_achievement(v_match.player1_id);
  perform check_top_10_achievement(v_match.player2_id);
end;
$$;

grant execute on function complete_match(uuid, uuid, int, int, int) to authenticated;
