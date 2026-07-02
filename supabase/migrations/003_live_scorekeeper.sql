-- ============================================================
-- Phase 6: Live Scorekeeper
-- Run this in your Supabase project's SQL Editor
-- ============================================================

-- ============================================
-- MATCHES
-- ============================================
create table matches (
  id uuid primary key default gen_random_uuid(),
  -- Matches are always started directly (Quick Match) — see Phase 9.5
  -- decision notes for why the earlier "challenge first" flow was removed.
  player1_id uuid references profiles(id) not null,
  player2_id uuid references profiles(id) not null,
  winner_id uuid references profiles(id),
  format text not null check (format in ('bo1', 'bo3', 'bo5')),
  status text not null check (status in ('in_progress', 'completed', 'abandoned')) default 'in_progress',

  -- Elo snapshot, so historical Elo doesn't drift if we ever recalculate.
  player1_elo_before int,
  player2_elo_before int,
  player1_elo_after int,
  player2_elo_after int,

  started_at timestamptz default now(),
  ended_at timestamptz,
  duration_seconds int,

  check (player1_id != player2_id)
);

-- Note: Postgres auto-names these inline foreign key constraints
-- matches_player1_id_fkey and matches_player2_id_fkey. The app code's
-- PostgREST embed syntax (src/lib/matches.ts) depends on these exact names.

create index matches_player1_idx on matches (player1_id);
create index matches_player2_idx on matches (player2_id);

alter table matches enable row level security;

-- Either player in the match can see it. (Later phases — leaderboards,
-- head-to-head — will need broader visibility; revisit then if so.)
create policy "Players can view their own matches"
  on matches for select
  to authenticated
  using (auth.uid() = player1_id or auth.uid() = player2_id);

create policy "Players can create matches they're part of"
  on matches for insert
  to authenticated
  with check (auth.uid() = player1_id or auth.uid() = player2_id);

create policy "Players can update their own matches"
  on matches for update
  to authenticated
  using (auth.uid() = player1_id or auth.uid() = player2_id)
  with check (auth.uid() = player1_id or auth.uid() = player2_id);

grant select, insert, update on matches to authenticated;

-- ============================================
-- MATCH SETS
-- ============================================
create table match_sets (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references matches(id) on delete cascade not null,
  set_number int not null,
  player1_score int not null default 0,
  player2_score int not null default 0,
  winner_id uuid references profiles(id),
  created_at timestamptz default now(),
  unique (match_id, set_number)
);

alter table match_sets enable row level security;

create policy "Players can view sets of their own matches"
  on match_sets for select
  to authenticated
  using (
    exists (
      select 1 from matches m
      where m.id = match_sets.match_id
        and (auth.uid() = m.player1_id or auth.uid() = m.player2_id)
    )
  );

create policy "Players can manage sets of their own matches"
  on match_sets for insert
  to authenticated
  with check (
    exists (
      select 1 from matches m
      where m.id = match_sets.match_id
        and (auth.uid() = m.player1_id or auth.uid() = m.player2_id)
    )
  );

create policy "Players can update sets of their own matches"
  on match_sets for update
  to authenticated
  using (
    exists (
      select 1 from matches m
      where m.id = match_sets.match_id
        and (auth.uid() = m.player1_id or auth.uid() = m.player2_id)
    )
  );

grant select, insert, update on match_sets to authenticated;

-- ============================================
-- MATCH POINTS (optional point-type detail layer)
-- ============================================
create table match_points (
  id uuid primary key default gen_random_uuid(),
  set_id uuid references match_sets(id) on delete cascade not null,
  scored_by uuid references profiles(id),
  point_type text check (point_type in (
    'forehand_winner', 'backhand_winner', 'smash', 'loop', 'push',
    'serve_ace', 'opponent_error', 'net_error', 'edge_ball', 'skip'
  )),
  point_number int not null,
  created_at timestamptz default now()
);

create index match_points_set_idx on match_points (set_id);

alter table match_points enable row level security;

create policy "Players can view points of their own matches"
  on match_points for select
  to authenticated
  using (
    exists (
      select 1 from match_sets ms
      join matches m on m.id = ms.match_id
      where ms.id = match_points.set_id
        and (auth.uid() = m.player1_id or auth.uid() = m.player2_id)
    )
  );

create policy "Players can record points in their own matches"
  on match_points for insert
  to authenticated
  with check (
    exists (
      select 1 from match_sets ms
      join matches m on m.id = ms.match_id
      where ms.id = match_points.set_id
        and (auth.uid() = m.player1_id or auth.uid() = m.player2_id)
    )
  );

grant select, insert on match_points to authenticated;

-- ============================================
-- Elo update function
-- ============================================
-- Standard Elo formula, K-factor 32 (a common default — meaningful rating
-- movement per match without being wildly volatile). Called once, when a
-- match transitions to 'completed', via the function below. This runs as
-- security definer so it can update BOTH players' profiles in one go,
-- even though a normal client can only update their own profile row
-- (per our Phase 3 RLS policy) — completing a match legitimately needs to
-- adjust the opponent's rating too.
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

  -- Standard Elo expected-score formula.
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

  -- Player 1 stats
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

  -- Player 2 stats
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

  -- Achievements (added in Phase 10) — checked here so any code calling
  -- complete_match automatically triggers achievement unlocks, without
  -- needing to remember to call these separately. Safe to reference these
  -- functions before they exist (see migration 005) since PL/pgSQL
  -- function bodies aren't validated against referenced objects until the
  -- function actually runs, not at creation time — as long as migrations
  -- are run in order before the app is used, this is never an issue.
  perform check_match_achievements(v_match.player1_id);
  perform check_match_achievements(v_match.player2_id);
  perform check_top_10_achievement(v_match.player1_id);
  perform check_top_10_achievement(v_match.player2_id);
end;
$$;

grant execute on function complete_match(uuid, uuid, int, int, int) to authenticated;
