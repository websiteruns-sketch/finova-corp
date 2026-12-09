# North Wind Financials

A mobile-first online banking platform built with **Next.js 14 (App Router)** +
**Tailwind CSS**, backed by **Supabase** (Postgres, Auth, Storage, Realtime).

## Run locally

```bash
npm install
# create .env.local with your Supabase keys (see supabase/SETUP.md)
npm run dev      # http://localhost:3210
```

## Backend

See [`supabase/SETUP.md`](./supabase/SETUP.md). Run [`supabase/schema.sql`](./supabase/schema.sql)
once, disable email confirmation, and set the env vars (locally + on Vercel).

- **Auth:** Supabase email/password. Sign up creates a profile + starter account.
- **Admin:** access is an **email allowlist** (`ADMIN_EMAILS`). Sign in with an
  allow-listed email, then open `/admin`. Admin writes go through server routes
  using the service-role key; user transfers use the `perform_transfer` RPC.
- **App PIN:** a 4-digit convenience lock stored per profile (default `1990`).

## Key routes

- `/landing` – public marketing page
- `/login`, `/signup` – auth
- `/` – dashboard (requires login + PIN)
- `/send`, `/receive`, `/cards`, `/history`, `/stats`, `/messages`, `/account`
- `/admin`, `/admin/[id]` – admin console

## Deploy to Vercel

This is a standard Next.js app and deploys with **zero configuration**.

1. Push this folder to a Git provider (GitHub/GitLab/Bitbucket).
2. In Vercel, **Add New → Project** and import the repo.
3. Framework preset: **Next.js** (auto-detected). Build: `next build`. No env vars needed.
4. Deploy.

If this app lives in a subfolder of a larger repo, set Vercel's **Root Directory**
to `harbor-corporate-bank`.
