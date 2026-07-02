-- ============================================================
-- Phase 9.5: Remove Challenges feature
--
-- Decision: matches are now started only via Quick Match (direct, from
-- the Friends/Play screens) or by physically being together and tapping
-- Quick Match — no formal "challenge and wait for accept" step. Run this
-- in your Supabase SQL Editor.
-- ============================================================

-- Drop the trigger and function that generated challenge-related
-- notifications, before dropping the table they reference.
drop trigger if exists on_challenge_change on challenges;
drop function if exists notify_on_challenge();

-- matches.challenge_id referenced challenges(id) — drop that column first
-- so the challenges table has no remaining dependents.
alter table matches drop column if exists challenge_id;

-- Remove any challenge-related notifications already in users' feeds,
-- since their payload (challenge_id) would now point at nothing.
delete from notifications where type in ('challenge_received', 'challenge_accepted');

-- Update the notifications type check constraint to drop the now-unused
-- challenge-related values.
alter table notifications drop constraint if exists notifications_type_check;
alter table notifications add constraint notifications_type_check
  check (type in ('friend_request', 'friend_request_accepted'));

drop table if exists challenges cascade;
