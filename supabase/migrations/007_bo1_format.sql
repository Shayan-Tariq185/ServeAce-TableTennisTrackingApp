-- ============================================================
-- Add Best of 1 match format
-- Run this in your Supabase project's SQL Editor
-- ============================================================

alter table matches drop constraint if exists matches_format_check;
alter table matches add constraint matches_format_check
  check (format in ('bo1', 'bo3', 'bo5'));
