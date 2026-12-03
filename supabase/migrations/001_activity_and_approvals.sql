-- ============================================================
-- Migration: member activity trail + transaction approvals
-- Run once in Supabase → SQL Editor on an existing database.
-- (A fresh database gets all of this from schema.sql instead.)
-- Safe to re-run.
-- ============================================================

-- ---------- 1. Activity trail ----------
-- Records what a member did, including attempts that never became a
-- transaction (tried to send money, blocked withdrawal, wrong PIN).

create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'info',               -- auth | transfer | withdrawal | request | card | security | profile
  title text not null,
  detail text,
  amount numeric(18,2),
  currency text,
  method text,
  status text not null default 'info',             -- info | success | pending | failed | blocked
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_user on public.activity (user_id, created_at desc);
create index if not exists idx_tx_status on public.transactions (status, created_at desc);

alter table public.activity enable row level security;

-- Append-only for the member (no update/delete policy); admins read it all
-- through the service role.
drop policy if exists "activity_select_own" on public.activity;
create policy "activity_select_own" on public.activity
  for select using (user_id = auth.uid());
drop policy if exists "activity_insert_own" on public.activity;
create policy "activity_insert_own" on public.activity
  for insert with check (user_id = auth.uid());

-- ---------- 2. Transfers now place a hold, pending admin approval ----------
-- The amount leaves `available` immediately but stays in `balance` until an
-- admin approves the transaction (approval debits the balance, a decline
-- releases the hold). Existing rows are untouched.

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
  v_uid uuid := auth.uid();
  v_acc public.accounts;
  v_prof public.profiles;
  v_tx public.transactions;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_prof from public.profiles where id = v_uid;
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

  -- Hold the funds: available drops now, balance clears on approval.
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
          'To ' || coalesce(p_payee ->> 'name','Recipient') ||
          ' from ' || v_acc.label,
          p_amount, v_acc.currency, p_method, 'pending');

  return v_tx;
end;
$$;
