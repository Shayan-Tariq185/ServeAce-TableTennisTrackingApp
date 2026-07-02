-- ============================================================
-- Phase 5: Friends + Availability
--
-- Note: this file originally also created a Challenges feature (formal
-- "send/accept a challenge before starting a match"). That was removed in
-- favor of Quick Match + Availability only — see Phase 9.5 decision notes.
-- This file has been edited to no longer create Challenges at all, so a
-- fresh setup from scratch skips it entirely. If you already ran an older
-- version of this file, run migration 004_remove_challenges.sql instead.
--
-- Run this in your Supabase project's SQL Editor
--
-- NOTE on permissions: same as Phase 3 — "Automatically expose new tables"
-- is off on this project, so every new table below gets explicit GRANTs in
-- addition to its RLS policies. RLS still controls which ROWS are visible;
-- GRANTs just establish that a role may touch the table at all.
-- ============================================================

-- ============================================
-- FRIENDSHIPS
-- ============================================
create table friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid references profiles(id) on delete cascade not null,
  recipient_id uuid references profiles(id) on delete cascade not null,
  status text not null check (status in ('pending', 'accepted', 'rejected')) default 'pending',
  created_at timestamptz default now(),
  unique (requester_id, recipient_id),
  check (requester_id != recipient_id)
);

-- Note: Postgres auto-names these inline foreign key constraints
-- friendships_requester_id_fkey and friendships_recipient_id_fkey
-- (the {table}_{column}_fkey convention). The app code's PostgREST embed
-- syntax (src/lib/friends.ts) depends on these exact names.

create index friendships_requester_idx on friendships (requester_id);
create index friendships_recipient_idx on friendships (recipient_id);

alter table friendships enable row level security;

-- You can see a friendship row if you're either party in it.
create policy "Users can view their own friendships"
  on friendships for select
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = recipient_id);

-- You can only send a request as yourself.
create policy "Users can send friend requests"
  on friendships for insert
  to authenticated
  with check (auth.uid() = requester_id);

-- Only the recipient can accept/reject; either party can update otherwise
-- (e.g. cancelling a sent request is modeled as the requester deleting it,
-- not updating it — see the delete policy below).
create policy "Recipients can respond to friend requests"
  on friendships for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- Either party can remove a friendship: the requester cancelling a pending
-- request, or either side unfriending an accepted one.
create policy "Either party can delete a friendship"
  on friendships for delete
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = recipient_id);

grant select, insert, update, delete on friendships to authenticated;

-- ============================================
-- NOTIFICATIONS (in-app feed)
-- ============================================
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  type text not null check (type in (
    'friend_request', 'friend_request_accepted'
  )),
  payload jsonb not null default '{}'::jsonb,
  read boolean not null default false,
  created_at timestamptz default now()
);

create index notifications_user_idx on notifications (user_id, created_at desc);

alter table notifications enable row level security;

create policy "Users can view their own notifications"
  on notifications for select
  to authenticated
  using (auth.uid() = user_id);

-- Users only ever mark their own notifications read — notifications
-- themselves are created by triggers (below), not directly by clients.
create policy "Users can update their own notifications"
  on notifications for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, update on notifications to authenticated;
-- Insert is intentionally NOT granted to authenticated/anon — notifications
-- are only ever created by the trigger functions below (which run as the
-- table owner and bypass RLS/grants), never directly by client code. This
-- stops a user from spoofing notifications into someone else's feed.

-- ============================================
-- Notification triggers
-- ============================================
-- Rather than having client code insert into `notifications` after every
-- friend request (which would need its own insert policy and could be
-- spoofed), we generate notifications server-side via a trigger. This
-- guarantees a notification is created exactly when the underlying event
-- happens, regardless of which client/code path caused it.

create or replace function notify_on_friend_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    insert into notifications (user_id, type, payload)
    values (
      new.recipient_id,
      'friend_request',
      jsonb_build_object('friendship_id', new.id, 'requester_id', new.requester_id)
    );
  elsif (tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted') then
    insert into notifications (user_id, type, payload)
    values (
      new.requester_id,
      'friend_request_accepted',
      jsonb_build_object('friendship_id', new.id, 'recipient_id', new.recipient_id)
    );
  end if;
  return new;
end;
$$;

create trigger on_friendship_change
  after insert or update on friendships
  for each row
  execute function notify_on_friend_request();

-- ============================================
-- Username search function
-- ============================================
-- Friend search needs to look players up by username/name, but profiles
-- are only readable by `authenticated` (correctly locked down in Phase 3 —
-- no anon read access). This is fine since search only ever happens from
-- inside the app, where the user is already logged in; no new function
-- needed here, just confirming profiles' existing SELECT policy covers it.
