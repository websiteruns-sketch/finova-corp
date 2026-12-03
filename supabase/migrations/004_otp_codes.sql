-- ============================================================
-- Migration: admin-generated, time-limited transfer OTP codes
-- Run once in Supabase → SQL Editor. Safe to re-run.
--
-- An admin generates a 6-digit code that works for any member for 15
-- minutes, then expires. Verified server-side so expiry can't be faked.
-- The old static demo codes stay as a fallback unless disabled.
-- ============================================================

create table if not exists public.otp_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  created_by text,                                 -- admin email, for the trail
  note text                                        -- optional label
);

create index if not exists idx_otp_active on public.otp_codes (expires_at desc);

-- Written and read only by server routes (service role); no anon access.
alter table public.otp_codes enable row level security;
