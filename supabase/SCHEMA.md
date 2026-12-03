# Finova Corp — database schema

Everything lives in the `public` schema of one Supabase project. The runnable
source of truth is [`schema.sql`](./schema.sql) (fresh databases) plus
[`migrations/`](./migrations) (existing ones). This document explains it.

## How access works

| Who | Connects with | What they can do |
|---|---|---|
| **Member** (signed in) | anon key + their session | Read their own rows. Change only a few preference columns. Move money only through `perform_transfer()`. Enforced by RLS + column grants. |
| **Visitor** (no account) | anon key, no session | Nothing in the database directly. The guest chat goes through `/api/chat`. |
| **Admin** | server routes using the `service_role` key | Everything. `service_role` bypasses RLS. Being an admin means your email is listed in `ADMIN_EMAILS`, not a database role. |

## Relationships

```mermaid
erDiagram
  auth_users ||--|| profiles : "trigger creates"
  profiles ||--o{ accounts : owns
  profiles ||--o{ cards : owns
  profiles ||--o{ transactions : owns
  profiles ||--o{ messages : "support thread"
  profiles ||--o{ notifications : receives
  profiles ||--o{ activity : "audit trail"
  profiles }o--o| accounts : "active_account_id"
  accounts ||--o{ cards : "funds"
  accounts ||--o{ transactions : "posted to"
  cards ||--o{ transactions : "charged on"
  guest_threads ||--o{ guest_messages : contains
```

`otp_codes` stands alone: its codes aren't tied to a member.

Deleting an auth user cascades to their profile and everything they own.
Deleting an account deletes its cards; its transactions keep `account_id = null`.

## Tables

### `profiles`: one per member, created on signup
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | = `auth.users.id` |
| `name`, `email` | text | |
| `avatar_url` | text | public URL in the `avatars` bucket |
| `tier` | text | display label, e.g. "Private Client" |
| `status` | text | `active` · `pending` (awaiting approval) · `suspended` |
| `suspend_reason` | text | shown on the suspended screen |
| `tx_suspended`, `tx_suspend_reason` | bool, text | blocks outgoing transfers only |
| `pin` | text | 4 digits, `^[0-9]{4}$`. The app lock and transfer PIN, not the password. |
| `hide_balance` | bool | |
| `locale` | text | BCP-47; sets the app language and date/money format |
| `active_account_id` | uuid → `accounts` | the dashboard's selected account |
| `created_at` | timestamptz | |

**Members may update:** `name`, `avatar_url`, `pin`, `hide_balance`, `active_account_id`.

### `accounts`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid → `profiles` | |
| `label`, `type` | text | type: Checking · Savings · Multi-currency · Business |
| `currency` | text | ISO 4217, e.g. `USD` |
| `number`, `routing`, `iban`, `sort_code` | text | |
| `balance` | numeric(18,2) | ledger balance |
| `available` | numeric(18,2) | balance minus pending holds |
| `gradient` | text | Tailwind classes for the card face |
| `apy`, `is_primary`, `created_at` | | |

**Members may update:** nothing. Money moves only via `perform_transfer()` or admin routes.

### `cards`
| Column | Type | Notes |
|---|---|---|
| `id`, `user_id`, `account_id` | uuid | |
| `label`, `holder` | text | |
| `network` | text | `visa` · `mastercard` |
| `number`, `exp`, `cvv` | text | |
| `frozen` | bool | |
| `currency`, `gradient` | text | |
| `limit_amount`, `spent` | numeric(18,2) | monthly limit / spent this month, both ≥ 0 |

**Members may update:** `frozen`.

### `transactions`
| Column | Type | Notes |
|---|---|---|
| `id`, `user_id` | uuid | |
| `account_id`, `card_id` | uuid, nullable | set null if the account/card is deleted |
| `dir` | text | `credit` · `debit` |
| `title`, `category`, `method`, `memo` | text | |
| `amount` | numeric(18,2) | always ≥ 0; `dir` gives the sign |
| `currency` | text | |
| `status` | text | `pending` · `processing` · `completed` · `rejected` |
| `payee` | jsonb | `{ name, bank, accountNumber, method, details{} }` |
| `created_at` | timestamptz | the posted date. Admins can backdate it. |

**Members may update:** nothing.

### `messages`: member ↔ support chat
| Column | Type | Notes |
|---|---|---|
| `id`, `user_id` | uuid | |
| `sender` | text | `user` · `admin` |
| `author`, `body` | text | body uses light markdown |
| `attachments` | jsonb | `[{ id, kind: image\|file, name, mime, size, url }]` |
| `read` | bool | read by the other side |

**Members may:** insert as `sender = 'user'` with `read = false`, and set `read` on their own thread.

### `notifications`
`id`, `user_id`, `type` (info · security · credit · debit · card · message), `title`, `body`, `read`, `created_at`.
**Members may update:** `read`.

### `activity`: audit trail the admin console reads
`id`, `user_id`, `kind` (auth · transfer · withdrawal · request · card · security · profile · info), `title`, `detail`, `amount`, `currency`, `method`, `status` (info · success · pending · failed · blocked), `meta` jsonb (ip, city, user agent…), `created_at`.
**Members may:** insert their own rows (append-only). They can't edit or delete them.

### `guest_threads` / `guest_messages`: website visitor chat
- **Threads:** `visitor_id` (unique, random id stored in the browser), `name`, `email`, `status` (open · closed), `page`, `user_agent`, `last_message_at`.
- **Messages:** `thread_id`, `sender` (guest · admin), `author`, `body`, `attachments`, `read`.
- Server-only: RLS is on with no policies.

### `otp_codes`: admin-issued transfer verification codes
`code` (6 digits), `expires_at` (15 minutes after creation), `created_by` (admin email), `note`. Server-only.

## Functions and triggers

- **`handle_new_user()`**, run by a trigger on `auth.users` insert: creates the profile using the `name` from the signup metadata. `/api/bootstrap` then opens the first USD account, sets `status = 'pending'` and applies the PIN chosen at signup.
- **`perform_transfer(from_account, amount, method, memo, payee)`**: callable by `authenticated` only. It does the following:
  1. Checks the caller owns the account, has `status = 'active'`, isn't transfer-suspended and has enough `available`.
  2. Holds the funds by lowering `available`. `balance` drops only when an admin approves; a decline releases the hold.
  3. Inserts a `pending` debit transaction, a notification and an activity row.
  4. Returns the transaction.

## Storage

| Bucket | Public | Who can upload | Who can replace a file |
|---|---|---|---|
| `avatars` | yes | signed-in users | the uploader only |
| `attachments` | yes | signed-in users; visitors via a signed URL from `/api/chat` | the uploader only |

## Realtime

`profiles`, `accounts`, `cards`, `transactions`, `messages` and `notifications` are in the
`supabase_realtime` publication. The member app subscribes to all six, filtered to its own rows, so balances, approvals, card freezes and new
messages appear without a refresh.

## Indexes

Per-member lookups: `(user_id, created_at)` on transactions, messages, notifications and activity; `user_id` on accounts and cards.
Admin queues: `transactions(status, created_at)`, `guest_threads(last_message_at)`, `guest_messages(thread_id, created_at)` and `otp_codes(expires_at)`.

## Migrations

| File | Adds |
|---|---|
| `001_activity_and_approvals` | `activity` table; transfers become pending holds |
| `002_guest_chat` | `guest_threads`, `guest_messages` |
| `003_member_locale` | `profiles.locale` |
| `004_otp_codes` | `otp_codes` |
| `005_security_hardening` | column grants, tighter policies, value checks, realtime for `profiles` and `cards`, `perform_transfer` status check |
