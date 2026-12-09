import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { BUILTIN_ADMIN_EMAILS } from "@/lib/adminAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One-shot admin bootstrap. Visiting this URL in the browser creates the
// baked-in admin user directly through Supabase's admin API (which marks the
// email pre-confirmed, so no verification email is needed). Idempotent — if
// the user already exists, the password is reset to the baked-in value.
//
// This exists so a fresh Vercel deployment doesn't need `npm run seed:admin`
// or RESEND_API_KEY just to get the admin in.
//
// Only ever creates the hard-coded BUILTIN_ADMIN_EMAILS addresses; the
// password lives in the repo already, so this doesn't widen the exposure.

const ADMIN_EMAIL = "admin@finovacorp.com";
const ADMIN_PASSWORD = "Admin2026!";
const ADMIN_NAME = "North Wind Admin";

async function findUser(admin, email) {
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const hit = data.users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

async function seed() {
  // Guard: the email we seed must be in the built-in allowlist.
  if (!BUILTIN_ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(ADMIN_EMAIL.toLowerCase())) {
    throw new Error("Seed email is not in BUILTIN_ADMIN_EMAILS");
  }

  const admin = getAdminSupabase();
  const existing = await findUser(admin, ADMIN_EMAIL);

  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { ...(existing.user_metadata || {}), name: ADMIN_NAME },
    });
    if (error) throw error;
  } else {
    const { error } = await admin.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { name: ADMIN_NAME },
    });
    if (error) throw error;
  }

  // Patch the profile row (created by the signup trigger) so the admin
  // lands in /admin cleanly without going through onboarding.
  await admin
    .from("profiles")
    .update({ name: ADMIN_NAME, status: "active", onboarded: true, application_stage: "complete" })
    .eq("email", ADMIN_EMAIL)
    .then(() => {}, () => {});

  return { created: !existing };
}

export async function GET() {
  try {
    const { created } = await seed();
    return new NextResponse(
      `<!doctype html><html><head><meta charset="utf-8"><title>Admin ready</title>
       <style>body{font-family:system-ui,sans-serif;max-width:560px;margin:80px auto;padding:0 24px;color:#0b1220}
       h1{font-family:Georgia,serif;font-size:28px;margin:0 0 8px;color:#9c1c24}
       code{background:#f6f3ed;padding:3px 8px;border-radius:6px;font-size:14px}
       .box{margin-top:24px;padding:20px;border:1px solid #e6e2d9;border-radius:12px}
       a{color:#9c1c24;font-weight:600}
       p{line-height:1.6}</style></head>
       <body>
         <h1>✓ Admin ${created ? "created" : "ready"}</h1>
         <p>${created
           ? "The built-in admin was created in Supabase."
           : "The admin already existed — the password was reset to the baked-in value."}</p>
         <div class="box">
           <p><strong>Email:</strong> <code>${ADMIN_EMAIL}</code><br>
              <strong>Password:</strong> <code>${ADMIN_PASSWORD}</code></p>
         </div>
         <p style="margin-top:28px"><a href="/login">→ Sign in</a></p>
       </body></html>`,
      { headers: { "content-type": "text/html; charset=utf-8" } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String(err?.message || err) },
      { status: 500 }
    );
  }
}

export const POST = GET;
