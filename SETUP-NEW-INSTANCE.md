# Standing up this instance

This is a second, independent copy of the North Wind Bank app. Same code, same
brand — its own database, its own domain, its own members. Nothing here talks
to the original project.

Work through these in order. Steps 1–3 take about ten minutes.

## 1. Create a new Supabase project

1. [supabase.com](https://supabase.com) → **New project**. Pick a region close
   to your users and save the database password somewhere safe.
2. Wait for it to finish provisioning (a minute or two).

## 2. Create the schema

Open **SQL Editor → New query**, paste the entire contents of
[`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.

That one file is the whole schema — profiles, accounts, cards, transactions,
messages, notifications, the activity trail, guest chat, row-level security,
the transfer function and the storage buckets. The files in
`supabase/migrations/` are only for upgrading an *existing* older database;
a fresh project does not need them.

Then turn **off** email confirmation, or new members can't sign in:
**Authentication → Providers → Email →** disable **Confirm email**.

## 3. Wire up the environment

```bash
cp .env.local.example .env.local
```

Fill in the three Supabase values from **Project Settings → API**. You can
leave `ADMIN_EMAILS` on the default (the baked-in admin — see below) or add
your own address. Then:

```bash
npm install
npm run dev
```

### Admin login

`admin@finovacorp.com` is hard-coded into the admin allowlist in
[`lib/adminAuth.js`](./lib/adminAuth.js), so this address is always an admin
even if the env vars are forgotten. Seed the account into Supabase once:

```bash
npm run seed:admin
```

Then sign in with:

```
Email:    admin@finovacorp.com
Password: Admin2026!
```

You'll land in the admin console at `/admin`. Re-run `npm run seed:admin`
any time to reset the password back to `Admin2026!`.

To add more admins, either edit `BUILTIN_ADMIN_EMAILS` in
`lib/adminAuth.js`, or put them in the `ADMIN_EMAILS` env var and sign them
up normally.

## 4. Deploy

1. Import this repository into Vercel.
2. Add the same five environment variables under
   **Settings → Environment Variables** (Production *and* Preview).
3. Deploy, then add your domain under **Settings → Domains** and follow the DNS
   records Vercel gives you.

## 5. Before anyone real uses it

- **Rotate the service-role key** if it has ever been pasted into a chat or a
  shared document (Settings → API → Reset service_role), and update it in
  `.env.local` and Vercel.
- **The transfer OTP is a fixed demo code** (`lib/otp.js`) that works for every
  member. It is not a second factor. Replace it with per-transfer codes
  generated and verified server-side before this handles real money.
- Rates, statistics and testimonials on the marketing pages are placeholders.
