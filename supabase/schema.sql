-- ============================================================
-- Finova Corp — complete Supabase schema
--
-- Run in Supabase → SQL Editor → New query → Run. Safe to re-run on a fresh
-- OR an existing project (every statement is idempotent), and it already
-- includes everything from supabase/migrations/001–005.
--
-- Design choices
--   · No email confirmation — members sign in straight after signup.
--   · Admins are an email allowlist (ADMIN_EMAILS env var), not a DB role.
--     Every admin action runs in a server route with the service_role key,
--     which bypasses RLS, so admins need no policies here.
--   · Members talk to the database with the anon key + their session, so RLS
--     below is the real security boundary for them.
--   · Two public storage buckets (avatars, attachments) and one private
--     bucket (kyc) for identity documents.
--
-- Contents
--   1. Tables            6. Row Level Security + column grants
--   9. Account applications (KYC) + onboarding
--   2. Constraints       7. Storage buckets + policies
--   3. Indexes           8. Realtime publication
--   4. Signup trigger
--   5. perform_transfer()
-- ============================================================


-- ============================================================
-- 1. Tables
-- ============================================================

-- One row per auth user, created by the signup trigger (section 4).
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  name              text not null default '',
  email             text not null default '',
  avatar_url        text,
  tier              text not null default 'Personal',      -- display label, e.g. "Private Client"
  status            text not null default 'active',        -- active | pending | suspended
  suspend_reason    text,                                  -- shown on the suspended screen
  tx_suspended      boolean not null default false,        -- blocks outgoing transfers only
  tx_suspend_reason text,
  pin               text not null default '1990',          -- 4-digit app PIN (not the password)
  hide_balance      boolean not null default false,
  locale            text not null default 'en-US',         -- BCP-47; drives language + date/money formats
  active_account_id uuid,                                  -- last account shown on the dashboard
  application_stage text not null default 'complete',      -- in_progress | info_requested | submitted | complete
  application_note  text,                                  -- changes support asked for
  onboarded         boolean not null default true,         -- false until a self-signup finishes the welcome tour
  created_at        timestamptz not null default now()
);

create table if not exists public.accounts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  label       text not null,                               -- "USD Everyday"
  type        text not null default 'Checking',            -- Checking | Savings | Multi-currency | Business
  currency    text not null default 'USD',                 -- ISO 4217
  number      text not null,                               -- grouped 16 digits
  routing     text,                                        -- US ABA
  iban        text,
  sort_code   text,                                        -- UK
  balance     numeric(18,2) not null default 0,            -- ledger balance
  available   numeric(18,2) not null default 0,            -- balance minus pending holds
  gradient    text,                                        -- Tailwind classes for the card face
  apy         text,
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.cards (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  account_id    uuid references public.accounts (id) on delete cascade,
  label         text not null default 'Virtual Card',
  network       text not null default 'visa',              -- visa | mastercard
  number        text not null,
  exp           text not null default '09/29',             -- MM/YY
  cvv           text not null,
  holder        text not null,
  frozen        boolean not null default false,
  gradient      text,
  currency      text not null default 'USD',
  limit_amount  numeric(18,2) not null default 5000,       -- monthly limit
  spent         numeric(18,2) not null default 0,          -- spent this month
  created_at    timestamptz not null default now()
);

create table if not exists public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  account_id  uuid references public.accounts (id) on delete set null,
  card_id     uuid references public.cards (id) on delete set null,
  dir         text not null,                               -- credit | debit
  title       text not null,
  category    text,                                        -- Income, Transfer, Shopping, …
  method      text,                                        -- ACH, Wire, Card, Instant, …
  amount      numeric(18,2) not null,                      -- always positive; dir gives the sign
  currency    text not null,
  status      text not null default 'completed',           -- pending | processing | completed | rejected
  memo        text,
  payee       jsonb,                                       -- { name, bank, accountNumber, method, details{} }
  created_at  timestamptz not null default now()           -- also the "posted" date; admins can backdate
);

-- Support chat for signed-in members (one thread per member).
create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  sender       text not null,                              -- user | admin
  author       text,                                       -- display name on the bubble
  body         text,                                       -- light markdown (**bold**, _italic_, lists)
  attachments  jsonb not null default '[]'::jsonb,         -- [{ id, kind: image|file, name, mime, size, url }]
  read         boolean not null default false,             -- read by the *other* side
  created_at   timestamptz not null default now()
);

create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null default 'info',                -- info | security | credit | debit | card | message
  title       text not null,
  body        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Audit trail of what a member did in the app — including attempts that never
-- became transactions (tried to send money, blocked transfer, wrong PIN).
create table if not exists public.activity (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null default 'info',                -- auth | transfer | withdrawal | request | card | security | profile | info
  title       text not null,
  detail      text,
  amount      numeric(18,2),
  currency    text,
  method      text,
  status      text not null default 'info',                -- info | success | pending | failed | blocked
  meta        jsonb not null default '{}'::jsonb,          -- e.g. { ip, city, country, userAgent }
  created_at  timestamptz not null default now()
);

-- Live chat with website visitors who have no account. Keyed by a random id
-- held in the visitor's browser; only ever touched by server routes.
create table if not exists public.guest_threads (
  id               uuid primary key default gen_random_uuid(),
  visitor_id       text not null unique,
  name             text,
  email            text,
  status           text not null default 'open',          -- open | closed
  page             text,                                   -- path where the chat started
  user_agent       text,
  last_message_at  timestamptz not null default now(),
  created_at       timestamptz not null default now()
);

create table if not exists public.guest_messages (
  id           uuid primary key default gen_random_uuid(),
  thread_id    uuid not null references public.guest_threads (id) on delete cascade,
  sender       text not null,                              -- guest | admin
  author       text,
  body         text,
  attachments  jsonb not null default '[]'::jsonb,
  read         boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Admin-generated transfer verification codes: 6 digits, valid for any
-- member's transfer for 15 minutes. Read and written only server-side.
create table if not exists public.otp_codes (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  created_by  text,                                        -- admin email
  note        text
);

-- Columns added after the first release (no-ops on a fresh database).
alter table public.profiles add column if not exists locale text not null default 'en-US';


-- ============================================================
-- 2. Constraints
-- Added NOT VALID so an existing database with legacy rows still runs this
-- script; new and updated rows are checked either way.
-- ============================================================

do $$
declare
  c record;
begin
  for c in
    select * from (values
      ('profiles',       'profiles_status_chk',       $c$check (status in ('active','pending','suspended'))$c$),
      ('profiles',       'profiles_pin_chk',          $c$check (pin ~ '^[0-9]{4}$')$c$),
      ('accounts',       'accounts_currency_chk',     $c$check (currency ~ '^[A-Z]{3}$')$c$),
      ('cards',          'cards_network_chk',         $c$check (network in ('visa','mastercard'))$c$),
      ('cards',          'cards_amounts_chk',         $c$check (limit_amount >= 0 and spent >= 0)$c$),
      ('transactions',   'transactions_dir_chk',      $c$check (dir in ('credit','debit'))$c$),
      ('transactions',   'transactions_status_chk',   $c$check (status in ('pending','processing','completed','rejected'))$c$),
      ('transactions',   'transactions_amount_chk',   $c$check (amount >= 0)$c$),
      ('messages',       'messages_sender_chk',       $c$check (sender in ('user','admin'))$c$),
      ('activity',       'activity_status_chk',       $c$check (status in ('info','success','pending','failed','blocked'))$c$),
      ('guest_threads',  'guest_threads_status_chk',  $c$check (status in ('open','closed'))$c$),
      ('guest_messages', 'guest_messages_sender_chk', $c$check (sender in ('guest','admin'))$c$)
    ) as t(tbl, name, def)
  loop
    if not exists (select 1 from pg_constraint where conname = c.name) then
      execute format('alter table public.%I add constraint %I %s not valid', c.tbl, c.name, c.def);
    end if;
  end loop;
end;
$$;

-- profiles.active_account_id → accounts (added separately: accounts is created after profiles).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_active_account_fk') then
    alter table public.profiles
      add constraint profiles_active_account_fk
      foreign key (active_account_id) references public.accounts (id) on delete set null
      not valid;
  end if;
end;
$$;


-- ============================================================
-- 3. Indexes
-- ============================================================

create index if not exists idx_accounts_user          on public.accounts (user_id);
create index if not exists idx_cards_user             on public.cards (user_id);
create index if not exists idx_cards_account          on public.cards (account_id);
create index if not exists idx_tx_user                on public.transactions (user_id, created_at desc);
create index if not exists idx_tx_status              on public.transactions (status, created_at desc);
create index if not exists idx_tx_account             on public.transactions (account_id);
create index if not exists idx_msg_user               on public.messages (user_id, created_at);
create index if not exists idx_notif_user             on public.notifications (user_id, created_at desc);
create index if not exists idx_activity_user          on public.activity (user_id, created_at desc);
create index if not exists idx_guest_threads_last     on public.guest_threads (last_message_at desc);
create index if not exists idx_guest_messages_thread  on public.guest_messages (thread_id, created_at);
create index if not exists idx_otp_active             on public.otp_codes (expires_at desc);


-- ============================================================
-- 4. Auto-create a profile when a user signs up
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============================================================
-- 5. perform_transfer() — the only way a member moves money
-- Checks the caller owns the account, is active, isn't transfer-suspended and
-- has the funds, then places a HOLD: `available` drops immediately, `balance`
-- only when an admin approves (a decline releases the hold). Runs as the
-- function owner so members never need write access to accounts/transactions.
-- ============================================================

create or replace function public.perform_transfer(
  p_from_account uuid,
  p_amount numeric,
  p_method text,
  p_memo text,
  p_payee jsonb
)
returns public.transactions
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_acc  public.accounts;
  v_prof public.profiles;
  v_tx   public.transactions;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_prof from public.profiles where id = v_uid;
  if not found or v_prof.status <> 'active' then
    raise exception 'This account is not active.';
  end if;
  if v_prof.tx_suspended then
    raise exception 'Transactions are suspended on this account.';
  end if;

  select * into v_acc from public.accounts where id = p_from_account and user_id = v_uid for update;
  if not found then
    raise exception 'Account not found';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter a valid amount';
  end if;
  if p_amount > v_acc.available then
    raise exception 'Insufficient funds';
  end if;

  update public.accounts
    set available = available - p_amount
    where id = v_acc.id;

  insert into public.transactions (user_id, account_id, dir, title, category, method, amount, currency, status, memo, payee)
  values (
    v_uid, v_acc.id, 'debit',
    'To ' || coalesce(p_payee ->> 'name', 'Recipient'),
    'Transfer', p_method, p_amount, v_acc.currency,
    'pending',
    p_memo, p_payee
  )
  returning * into v_tx;

  insert into public.notifications (user_id, type, title, body)
  values (v_uid, 'debit', 'Transfer submitted',
          p_method || ' · ' || coalesce(p_payee ->> 'name','Recipient') || ' · ' ||
          to_char(p_amount, 'FM999,999,990.00') || ' ' || v_acc.currency ||
          ' · pending review');

  insert into public.activity (user_id, kind, title, detail, amount, currency, method, status)
  values (v_uid, 'transfer', 'Submitted a transfer',
          'To ' || coalesce(p_payee ->> 'name','Recipient') || ' from ' || v_acc.label,
          p_amount, v_acc.currency, p_method, 'pending');

  return v_tx;
end;
$$;

revoke all on function public.perform_transfer(uuid, numeric, text, text, jsonb) from public, anon;
grant execute on function public.perform_transfer(uuid, numeric, text, text, jsonb) to authenticated;


-- ============================================================
-- 6. Row Level Security + column grants
--
-- RLS decides WHICH rows a member can touch; column grants decide WHICH
-- columns. Members may only change harmless preference columns — never
-- status, suspension, tier, balances, limits or message bodies.
-- (service_role bypasses all of this for the admin routes.)
-- ============================================================

alter table public.profiles        enable row level security;
alter table public.accounts        enable row level security;
alter table public.cards           enable row level security;
alter table public.transactions    enable row level security;
alter table public.messages        enable row level security;
alter table public.notifications   enable row level security;
alter table public.activity        enable row level security;
-- RLS on with NO policies = unreachable with the anon key; server-only.
alter table public.otp_codes       enable row level security;
alter table public.guest_threads   enable row level security;
alter table public.guest_messages  enable row level security;

-- Column-level write access for signed-in members.
revoke insert, update, delete on public.profiles      from anon, authenticated;
revoke insert, update, delete on public.accounts      from anon, authenticated;
revoke insert, update, delete on public.cards         from anon, authenticated;
revoke insert, update, delete on public.transactions  from anon, authenticated;
revoke insert, update, delete on public.messages      from anon, authenticated;
revoke insert, update, delete on public.notifications from anon, authenticated;
revoke insert, update, delete on public.activity      from anon, authenticated;

grant update (name, avatar_url, pin, hide_balance, active_account_id) on public.profiles to authenticated;
grant update (frozen)                                                  on public.cards to authenticated;
grant insert (user_id, sender, author, body, attachments, read)        on public.messages to authenticated;
grant update (read)                                                    on public.messages to authenticated;
grant update (read)                                                    on public.notifications to authenticated;
grant insert (user_id, kind, title, detail, amount, currency, method, status, meta)
                                                                       on public.activity to authenticated;

-- profiles: read + update own row (columns limited above)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- accounts / transactions: read own (money only moves via perform_transfer)
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "tx_select_own" on public.transactions;
create policy "tx_select_own" on public.transactions
  for select to authenticated using (user_id = auth.uid());

-- cards: read own + freeze/unfreeze own
drop policy if exists "cards_select_own" on public.cards;
create policy "cards_select_own" on public.cards
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "cards_update_own" on public.cards;
create policy "cards_update_own" on public.cards
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- messages: read own thread, send as "user" (unread), mark own thread read
drop policy if exists "msg_select_own" on public.messages;
create policy "msg_select_own" on public.messages
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "msg_insert_own" on public.messages;
create policy "msg_insert_own" on public.messages
  for insert to authenticated with check (user_id = auth.uid() and sender = 'user' and read = false);
drop policy if exists "msg_update_own" on public.messages;
create policy "msg_update_own" on public.messages
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- notifications: read own + mark read
drop policy if exists "notif_select_own" on public.notifications;
create policy "notif_select_own" on public.notifications
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "notif_update_own" on public.notifications;
create policy "notif_update_own" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- activity: append-only for the member; admins read it via service_role
drop policy if exists "activity_select_own" on public.activity;
create policy "activity_select_own" on public.activity
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "activity_insert_own" on public.activity;
create policy "activity_insert_own" on public.activity
  for insert to authenticated with check (user_id = auth.uid());


-- ============================================================
-- 7. Storage — public buckets for avatars + chat attachments
-- Anyone can read (URLs are unguessable); signed-in users can upload and
-- replace only their own files. Visitors upload through a signed URL that
-- /api/chat mints with the service role.
-- ============================================================

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true) on conflict (id) do nothing;

drop policy if exists "public read avatars" on storage.objects;
create policy "public read avatars" on storage.objects
  for select using (bucket_id in ('avatars','attachments'));

drop policy if exists "auth upload avatars" on storage.objects;
create policy "auth upload avatars" on storage.objects
  for insert to authenticated with check (bucket_id in ('avatars','attachments'));

drop policy if exists "auth update own objects" on storage.objects;
create policy "auth update own objects" on storage.objects
  for update to authenticated
  using (bucket_id in ('avatars','attachments') and owner_id = auth.uid()::text)
  with check (bucket_id in ('avatars','attachments') and owner_id = auth.uid()::text);


-- ============================================================
-- 8. Realtime — the member app subscribes to these for live updates
-- (balances, approvals, card freezes, new messages, notifications).
-- ============================================================

do $$
declare
  t text;
begin
  foreach t in array array['profiles','accounts','cards','transactions','messages','notifications'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;

-- ============================================================
-- 9. Account applications (KYC) + new-member onboarding
-- (see supabase/migrations/006_kyc_onboarding.sql for the full notes)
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


-- Done. Sign up in the app with an email listed in ADMIN_EMAILS for admin access.
