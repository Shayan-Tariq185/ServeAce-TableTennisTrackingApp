-- ============================================================
-- Phase 3: Auth + Profiles
-- Run this in your Supabase project's SQL Editor
-- (Dashboard -> SQL Editor -> New Query -> paste -> Run)
--
-- NOTE on permissions: this Supabase project has "Automatically expose new
-- tables" turned OFF (a deliberate choice, made when creating the project,
-- to avoid accidentally exposing tables before RLS is set up). That setting
-- is what normally issues base GRANTs to the `anon`/`authenticated` roles
-- automatically. With it off, we grant table-level access explicitly below.
-- RLS policies (further down) still control which ROWS each role can
-- actually see/modify — these GRANTs only establish that the role may
-- attempt to touch the table at all.
-- ============================================================

-- ============================================
-- UNIVERSITIES
-- ============================================
create table universities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

-- Seed FAST-NUCES Islamabad as the only university for now.
insert into universities (name) values ('FAST-NUCES Islamabad');

-- Universities are public read-only reference data — anyone can see the list
-- (needed for a signup dropdown), nobody can modify it from the client.
alter table universities enable row level security;

create policy "Universities are viewable by everyone"
  on universities for select
  using (true);

-- ============================================
-- PROFILES (extends Supabase auth.users)
-- ============================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null,
  avatar_url text,
  university_id uuid references universities(id),
  department text,
  bio text,
  playing_style text,
  dominant_hand text check (dominant_hand in ('left', 'right')),
  favorite_blade text,
  favorite_rubber text,

  -- Elo & derived stats (denormalized for fast dashboard reads, updated by triggers/functions later)
  elo_rating int not null default 1200,
  matches_played int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  current_streak int not null default 0,
  longest_win_streak int not null default 0,

  -- Availability (used starting Phase 5)
  is_available boolean not null default false,
  available_location text,
  available_until timestamptz,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Username lookups happen on every login (we look up the email behind a username),
-- so this needs to be fast and is queried very frequently.
create index profiles_username_idx on profiles (username);

alter table profiles enable row level security;

-- Anyone authenticated can view any profile (needed for leaderboards, friend search,
-- head-to-head later). This is a social app — profiles are not private by default.
create policy "Profiles are viewable by authenticated users"
  on profiles for select
  to authenticated
  using (true);

-- Note: we deliberately do NOT grant a broad `select` policy to `anon`.
-- Instead, the username-availability check during signup goes through the
-- narrow function below, which returns only a boolean — never any profile
-- data. This keeps full profile rows (name, stats, bio, etc.) unreadable to
-- anyone who isn't logged in, while still letting signup check usernames.

-- A user can only insert their own profile row (id must match their own auth uid).
create policy "Users can insert their own profile"
  on profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- A user can only update their own profile.
create policy "Users can update their own profile"
  on profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================
-- Username -> email lookup function
-- ============================================
-- Login screens only collect a username + password. Supabase Auth itself only
-- understands email + password, so to log in we need to resolve "username" to
-- the matching auth email first. This function does that lookup safely:
-- it runs with elevated privileges (security definer) so it can read auth.users
-- (which is never directly exposed to the client), but it only ever returns
-- an email string — nothing else from auth.users leaks out.
create or replace function get_email_for_username(lookup_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  result_email text;
begin
  select au.email into result_email
  from auth.users au
  join profiles p on p.id = au.id
  where p.username = lookup_username;

  return result_email;
end;
$$;

-- Allow anyone (even logged-out users, since this runs *before* login) to call
-- this function. It only ever returns an email or null — never anything sensitive.
grant execute on function get_email_for_username(text) to anon, authenticated;

-- ============================================
-- Username availability check function
-- ============================================
-- Signup needs to check whether a username is already taken, but at that
-- point the user is on the `anon` role (not authenticated yet). Rather than
-- granting `anon` a broad SELECT policy on profiles (which would expose every
-- column — name, stats, bio, etc. — to anyone, logged in or not), this
-- function returns only a boolean. No profile data is ever exposed.
create or replace function is_username_taken(check_username text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  return exists (
    select 1 from profiles where username = check_username
  );
end;
$$;

grant execute on function is_username_taken(text) to anon, authenticated;

-- ============================================
-- Table-level grants
-- ============================================
-- See the note at the top of this file: with "Automatically expose new
-- tables" off, these grants must be issued explicitly. RLS policies above
-- still restrict which rows are actually visible/writable per role.
grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to anon;
grant select on public.universities to authenticated, anon;
