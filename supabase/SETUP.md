# Supabase setup

One-time steps to stand up the backend. After this, the app can be wired to
Supabase (auth, database, storage, realtime).

## 1. Run the schema

1. Open your project → **SQL Editor** → **New query**.
2. Paste the entire contents of [`schema.sql`](./schema.sql) and click **Run**.
   - Creates every table, constraint and index.
   - Enables Row Level Security, policies and column grants (members only see their own data and can only change a few preference columns).
   - Adds the signup trigger that creates a profile.
   - Adds `perform_transfer(...)` for safe, atomic money movement.
   - Creates the public `avatars` and `attachments` storage buckets.
   - Enables realtime on the live tables.
   - Safe to re-run.

See [`SCHEMA.md`](./SCHEMA.md) for a table-by-table explanation.

### Already have a database?

Run the files in [`migrations/`](./migrations) you haven't applied yet, in order (each is safe to re-run). Or simply re-run `schema.sql`, which now includes all of them.

| File | What it does |
|---|---|
| `001_activity_and_approvals.sql` | Adds the `activity` table (the member audit trail the admin console reads) and switches `perform_transfer` to hold funds as a `pending` transaction until an admin approves it. |
| `002_guest_chat.sql` | Adds `guest_threads` and `guest_messages` for website visitors without an account. |
| `003_member_locale.sql` | Adds `profiles.locale` (language and regional formats). |
| `004_otp_codes.sql` | Adds `otp_codes` for admin-issued transfer verification codes. |
| `005_security_hardening.sql` | **Important.** Stops members from changing their own status, suspension, tier, card limits or message text. Restricts file overwrites to the uploader. Adds realtime for `profiles` and `cards`, and value checks. |

## 2. Turn ON email confirmation

New members must verify their email before they can sign in.

1. Dashboard → **Authentication** → **Sign In / Providers** → **Email** → turn **"Confirm email" ON**.
2. Optional: **Authentication** → **Email** → **Email OTP Expiration** sets how long a verification link
   works (default 3600 s = 1 hour; the email tells members "an hour").

The app sends the verification email itself, branded and through Resend, so you don't need to edit Supabase's
email templates or SMTP settings. It does need these env vars (step 3):

- `RESEND_API_KEY`, plus `EMAIL_FROM` on a domain verified in Resend (Resend's shared sender only delivers
  to the Resend account owner).
- `NEXT_PUBLIC_SITE_URL`, the public address the link in the email points to, e.g. `https://your-domain.com`.

Without `RESEND_API_KEY`, sign-up is refused with a "temporarily unavailable" message rather than creating
accounts nobody can verify. Accounts an admin creates in the console are pre-verified.

## 3. Environment variables

Local `.env.local` is already set. Add the same to **Vercel** →
Project → Settings → **Environment Variables** (Production + Preview):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | your project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (secret) |
| `ADMIN_EMAILS` | comma-separated admin emails |
| `NEXT_PUBLIC_ADMIN_EMAILS` | same list (used only to show the admin UI) |
| `RESEND_API_KEY` | Resend API key, **required for sign-up** (verification emails) |
| `EMAIL_FROM` | e.g. `Finova Corp <support@your-domain.com>` on a Resend-verified domain |
| `NEXT_PUBLIC_SITE_URL` | public site address used in email links, e.g. `https://your-domain.com` |

## 4. Admin access

Admins are controlled by the **email allowlist** above. Once the app is wired,
sign up with an email in `ADMIN_EMAILS` and you'll have admin rights — no special
account needed.

## 5. Security note

The `service_role` key was shared in chat during setup. Once everything works,
**rotate it** (Settings → API → Reset service_role) and update `.env.local` +
Vercel. It must never be committed or exposed to the browser.
