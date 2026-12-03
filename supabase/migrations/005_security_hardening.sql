-- ============================================================
-- Migration 005: security hardening + schema consolidation
-- Run once in Supabase → SQL Editor on a database set up before this
-- change. Safe to re-run. (A fresh database gets this from schema.sql.)
--
-- What it fixes
--   · Members could UPDATE any column of their own profile with the anon
--     key — including status, tx_suspended and tier, i.e. lift their own
--     suspension. Column grants now limit them to name, avatar_url, pin,
--     hide_balance and active_account_id.
--   · Members could change any column of their own cards (limit, spent,
--     number…) — now only `frozen`.
--   · Members could rewrite message / notification bodies — now only `read`.
--   · Members could insert messages marked as already read.
--   · Any signed-in user could overwrite any uploaded file — now only
--     their own.
--   · perform_transfer() now also refuses pending/suspended members, and
--     can no longer be called by the anon role.
--   · Realtime was missing `profiles` and `cards`, so approvals and card
--     freezes didn't push live to the member app.
--   · Adds value checks (status, direction, sender…), a few indexes, and a
--     foreign key on profiles.active_account_id.
-- ============================================================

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
-- 3. Indexes (new ones)
-- ============================================================

create index if not exists idx_cards_account on public.cards (account_id);
create index if not exists idx_tx_account    on public.transactions (account_id);
create index if not exists idx_otp_active    on public.otp_codes (expires_at desc);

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
