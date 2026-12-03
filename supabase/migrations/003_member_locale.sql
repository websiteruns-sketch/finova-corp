-- ============================================================
-- Migration: per-member language / regional formatting
-- Run once in Supabase → SQL Editor. Safe to re-run.
--
-- Holds a BCP-47 locale (en-US, de-DE, fr-FR …). It drives the member
-- app's translated strings and every date, time and money format, so a
-- member set to de-DE sees "5. Aug. 2026" and "1.234,56 €".
-- ============================================================

alter table public.profiles
  add column if not exists locale text not null default 'en-US';
