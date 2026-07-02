-- ============================================================
-- Phase 12: Signup optional fields (racket setup) + profile photo storage
-- Run this in your Supabase project's SQL Editor
-- ============================================================

-- ============================================
-- Racket setup columns
-- ============================================
-- Replaces the old single favorite_blade/favorite_rubber columns (which
-- never actually shipped any UI to fill them in) with a proper model of
-- how table tennis equipment really works: either a readymade racket
-- (one name) or a custom setup (blade + two separately-chosen rubbers,
-- one per side).
alter table profiles drop column if exists favorite_blade;
alter table profiles drop column if exists favorite_rubber;

alter table profiles add column racket_type text check (racket_type in ('readymade', 'custom'));
alter table profiles add column racket_name text;        -- readymade only
alter table profiles add column blade_name text;          -- custom only
alter table profiles add column rubber_red_name text;     -- custom only
alter table profiles add column rubber_black_name text;   -- custom only

-- ============================================
-- Avatar storage
-- ============================================
-- Supabase Storage bucket for profile photos. Public read (so anyone can
-- see avatars, consistent with profiles being public — see Phase 3/5
-- policies), but uploads restricted to the owner of the matching folder.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Anyone can view avatar images (they're public profile pictures).
create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- A user can only upload into a folder named after their own user id
-- (e.g. avatars/<user_id>/photo.jpg) — enforced by checking the first
-- path segment against auth.uid().
create policy "Users can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
