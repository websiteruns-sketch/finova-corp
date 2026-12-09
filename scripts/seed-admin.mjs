#!/usr/bin/env node
// Seed the built-in admin into Supabase.
//
// Creates admin@finovacorp.com with password Admin2026! (or updates
// the password if the user already exists). The email is also hard-coded into
// the admin allowlist in lib/adminAuth.js, so this user lands in /admin on
// first sign-in.
//
// Usage:
//   node scripts/seed-admin.mjs
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
// (or the current environment). Safe to re-run.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Load .env.local if present (no extra dependency).
const here = dirname(fileURLToPath(import.meta.url));
try {
  const env = readFileSync(resolve(here, "..", ".env.local"), "utf8");
  for (const line of env.split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* no .env.local, use the shell env */
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — add them to .env.local first."
  );
  process.exit(1);
}

const ADMIN_EMAIL = "admin@finovacorp.com";
const ADMIN_PASSWORD = "Admin2026!";
const ADMIN_NAME = "North Wind Admin";

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findUser(email) {
  // listUsers paginates; the first page is plenty for a fresh instance,
  // and we look through a few just in case.
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const hit = data.users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

async function main() {
  console.log(`Seeding admin: ${ADMIN_EMAIL}`);

  const existing = await findUser(ADMIN_EMAIL);

  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { ...(existing.user_metadata || {}), name: ADMIN_NAME },
    });
    if (error) throw error;
    console.log("✔ Admin already existed — password reset to the baked-in value.");
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { name: ADMIN_NAME },
    });
    if (error) throw error;
    console.log(`✔ Admin created (id ${data.user.id}).`);
  }

  // Make sure the matching profile row carries a sensible name + active status.
  // The signup trigger creates the row; this patches it afterwards.
  const { error: pErr } = await admin
    .from("profiles")
    .update({ name: ADMIN_NAME, status: "active", onboarded: true, application_stage: "complete" })
    .eq("email", ADMIN_EMAIL);
  if (pErr) console.warn("(profile patch failed — not fatal)", pErr.message);

  console.log("");
  console.log("Done. Sign in with:");
  console.log(`  Email:    ${ADMIN_EMAIL}`);
  console.log(`  Password: ${ADMIN_PASSWORD}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
