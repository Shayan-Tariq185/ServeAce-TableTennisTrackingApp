-- ============================================================
-- Community System
-- Run this in your Supabase project's SQL Editor
-- ============================================================

-- ============================================
-- COMMUNITIES table
-- ============================================
create table communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

alter table communities enable row level security;

-- Anyone authenticated can read communities (needed to validate invite codes)
create policy "Communities are readable by authenticated users"
  on communities for select
  to authenticated
  using (true);

-- Only the creator can update their community
create policy "Creator can update their community"
  on communities for update
  to authenticated
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

grant select, insert, update on communities to authenticated;

-- ============================================
-- Add community fields to profiles
-- ============================================
alter table profiles
  add column if not exists community_id uuid references communities(id) on delete set null,
  add column if not exists community_elo int not null default 1200,
  add column if not exists community_joined_at timestamptz;

create index if not exists profiles_community_idx on profiles (community_id);

-- ============================================
-- create_community function
-- Creates a community and auto-joins the creator
-- ============================================
create or replace function create_community(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite_code text;
  v_community_id uuid;
  v_existing_community uuid;
begin
  -- Check user isn't already in a community
  select community_id into v_existing_community
  from profiles where id = auth.uid();

  if v_existing_community is not null then
    raise exception 'You are already in a community. Leave it before creating a new one.';
  end if;

  -- Generate a unique 8-char alphanumeric invite code
  loop
    v_invite_code := upper(substring(md5(random()::text) from 1 for 8));
    exit when not exists (select 1 from communities where invite_code = v_invite_code);
  end loop;

  -- Create the community
  insert into communities (name, invite_code, created_by)
  values (p_name, v_invite_code, auth.uid())
  returning id into v_community_id;

  -- Auto-join the creator
  update profiles set
    community_id = v_community_id,
    community_elo = 1200,
    community_joined_at = now()
  where id = auth.uid();

  return v_community_id;
end;
$$;

grant execute on function create_community(text) to authenticated;

-- ============================================
-- join_community function
-- ============================================
create or replace function join_community(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_community_id uuid;
  v_existing_community uuid;
begin
  -- Find the community by invite code
  select id into v_community_id
  from communities
  where invite_code = upper(p_invite_code);

  if v_community_id is null then
    raise exception 'Invalid invite code. Please check and try again.';
  end if;

  -- Check user isn't already in a community
  select community_id into v_existing_community
  from profiles where id = auth.uid();

  if v_existing_community is not null then
    if v_existing_community = v_community_id then
      raise exception 'You are already in this community.';
    else
      raise exception 'You are already in a community. Leave it before joining a new one.';
    end if;
  end if;

  -- Join the community — reset community_elo to 1200 for a fresh start
  update profiles set
    community_id = v_community_id,
    community_elo = 1200,
    community_joined_at = now()
  where id = auth.uid();

  return v_community_id;
end;
$$;

grant execute on function join_community(text) to authenticated;

-- ============================================
-- leave_community function
-- ============================================
create or replace function leave_community()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update profiles set
    community_id = null,
    community_joined_at = null
    -- community_elo intentionally NOT reset — preserved for when they rejoin
    -- history is also fully preserved (matches, achievements, global elo)
  where id = auth.uid();
end;
$$;

grant execute on function leave_community() to authenticated;

-- ============================================
-- Update complete_match to also update community_elo
-- Only when BOTH players are in the SAME community
-- (cross-community or no-community matches don't affect community rankings)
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
  v_p1_community_elo int;
  v_p2_community_elo int;
  v_new_p1_community_elo int;
  v_new_p2_community_elo int;
  v_p1_community_id uuid;
  v_p2_community_id uuid;
  k_factor constant int := 32;
begin
  select * into v_match from matches where id = p_match_id;

  if v_match is null then
    raise exception 'Match not found';
  end if;

  if v_match.status = 'completed' then
    raise exception 'Match already completed';
  end if;

  -- Always mark match as completed
  update matches set
    status = 'completed',
    winner_id = p_winner_id,
    ended_at = now(),
    duration_seconds = p_duration_seconds
  where id = p_match_id;

  -- Private matches: skip all Elo updates
  if v_match.is_private then
    return;
  end if;

  -- Fetch player Elo and community info
  select elo_rating, community_elo, community_id
  into v_p1_elo, v_p1_community_elo, v_p1_community_id
  from profiles where id = v_match.player1_id;

  select elo_rating, community_elo, community_id
  into v_p2_elo, v_p2_community_elo, v_p2_community_id
  from profiles where id = v_match.player2_id;

  -- Global Elo calculation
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

  -- Community Elo: only update if BOTH players are in the SAME community
  if v_p1_community_id is not null
     and v_p2_community_id is not null
     and v_p1_community_id = v_p2_community_id then

    v_expected_p1 := 1.0 / (1.0 + power(10, (v_p2_community_elo - v_p1_community_elo) / 400.0));
    v_expected_p2 := 1.0 / (1.0 + power(10, (v_p1_community_elo - v_p2_community_elo) / 400.0));
    v_new_p1_community_elo := round(v_p1_community_elo + k_factor * (v_score_p1 - v_expected_p1));
    v_new_p2_community_elo := round(v_p2_community_elo + k_factor * (v_score_p2 - v_expected_p2));

    update profiles set community_elo = v_new_p1_community_elo
    where id = v_match.player1_id;

    update profiles set community_elo = v_new_p2_community_elo
    where id = v_match.player2_id;
  end if;

  -- Update global stats and Elo for player 1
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

  -- Update global stats and Elo for player 2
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

  -- Achievement checks (public matches only)
  perform check_match_achievements(v_match.player1_id);
  perform check_match_achievements(v_match.player2_id);
  perform check_top_10_achievement(v_match.player1_id);
  perform check_top_10_achievement(v_match.player2_id);
end;
$$;

grant execute on function complete_match(uuid, uuid, int, int, int) to authenticated;
