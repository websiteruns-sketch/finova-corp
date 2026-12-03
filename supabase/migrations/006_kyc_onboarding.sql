-- ============================================================
-- Migration 006: account applications (KYC) + new-member onboarding
-- Run once in Supabase → SQL Editor. Safe to re-run. (A fresh database gets
-- this from schema.sql.)
--
-- What it adds
--   · profiles.application_stage — where a self-service applicant is:
--       in_progress    filling in phases 2–3 of the application
--       info_requested support asked for changes; applicant can edit again
--       submitted      waiting for support to review
--       complete       no application needed (approved, legacy, or created
--                      by an admin) — the default, so existing members and
--                      admin-created members are never sent through it
--   · profiles.application_note — what support asked to be changed.
--   · profiles.onboarded — false only for self-service signups, until they
--     finish the welcome walkthrough after approval.
--   · kyc_applications — the application form + uploaded document list.
--     Members can read their own row; every write goes through
--     /api/application (service role), which validates it.
--   · A PRIVATE storage bucket `kyc` for identity documents. Members can
--     upload to and read only their own folder (<user id>/…); nobody else
--     can read them except the server (service role) for admin review.
-- ============================================================

alter table public.profiles add column if not exists application_stage text not null default 'complete';
alter table public.profiles add column if not exists application_note  text;
alter table public.profiles add column if not exists onboarded         boolean not null default true;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_application_stage_chk') then
    alter table public.profiles
      add constraint profiles_application_stage_chk
      check (application_stage in ('in_progress','info_requested','submitted','complete')) not valid;
  end if;
end;
$$;

-- Members may mark their own onboarding as done (nothing else new).
grant update (onboarded) on public.profiles to authenticated;

create table if not exists public.kyc_applications (
  user_id       uuid primary key references public.profiles (id) on delete cascade,
  account_type  text not null default 'individual',              -- individual | corporate
  data          jsonb not null default '{}'::jsonb,              -- every form answer, keyed by field
  documents     jsonb not null default '[]'::jsonb,              -- [{ id, type, path, name, mime, size, uploadedAt }]
  submitted_at  timestamptz,
  reviewed_at   timestamptz,
  review_note   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'kyc_applications_type_chk') then
    alter table public.kyc_applications
      add constraint kyc_applications_type_chk check (account_type in ('individual','corporate')) not valid;
  end if;
end;
$$;

alter table public.kyc_applications enable row level security;

drop policy if exists "own application" on public.kyc_applications;
create policy "own application" on public.kyc_applications
  for select to authenticated using (auth.uid() = user_id);

revoke insert, update, delete on public.kyc_applications from anon, authenticated;

-- Private bucket for identity documents: 10 MB per file, images + PDF only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kyc', 'kyc', false, 10485760,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kyc upload own folder" on storage.objects;
create policy "kyc upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "kyc read own folder" on storage.objects;
create policy "kyc read own folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "kyc delete own folder" on storage.objects;
create policy "kyc delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);
