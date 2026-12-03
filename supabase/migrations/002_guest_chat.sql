-- ============================================================
-- Migration: live chat for visitors who don't have an account
-- Run once in Supabase → SQL Editor. Safe to re-run.
--
-- Signed-in members keep using public.messages (their thread is tied to
-- their profile). Visitors on the marketing site have no auth user, so
-- their conversations live here, keyed by a random id held in the
-- browser. Everything is written by the server with the service_role key
-- via /api/chat, so RLS is enabled with NO policies — the anon key can't
-- read or write these tables directly.
-- ============================================================

create table if not exists public.guest_threads (
  id uuid primary key default gen_random_uuid(),
  visitor_id text not null unique,               -- random id stored in the visitor's browser
  name text,
  email text,
  status text not null default 'open',           -- open | closed
  page text,                                     -- where the chat was started
  user_agent text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.guest_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.guest_threads (id) on delete cascade,
  sender text not null,                          -- guest | admin
  author text,
  body text,
  attachments jsonb not null default '[]'::jsonb,
  read boolean not null default false,           -- guest messages: read by an admin yet?
  created_at timestamptz not null default now()
);

create index if not exists idx_guest_threads_last on public.guest_threads (last_message_at desc);
create index if not exists idx_guest_messages_thread on public.guest_messages (thread_id, created_at);

-- No policies: only the service role (server routes) may touch these.
alter table public.guest_threads  enable row level security;
alter table public.guest_messages enable row level security;
