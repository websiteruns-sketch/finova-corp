import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { emailConfigured } from "@/lib/email";
import { findUserByEmail, sendVerificationForExistingUser } from "@/lib/verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Best-effort throttle: one email per address per minute per server instance.
const lastSent = new Map();
const COOLDOWN_MS = 60 * 1000;

// Resend the verification email. Always answers the same way, whether or not
// the address exists or is already verified, so it can't be used to probe
// which emails have accounts.
export async function POST(req) {
  const generic = NextResponse.json({
    ok: true,
    message: "If that email has an unverified account, a new link is on its way.",
  });

  let email = "";
  try {
    email = String((await req.json()).email || "").trim().toLowerCase();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || !emailConfigured()) return generic;

  const prev = lastSent.get(email) || 0;
  if (Date.now() - prev < COOLDOWN_MS) {
    return NextResponse.json(
      { ok: false, error: "Please wait a minute before requesting another email." },
      { status: 429 }
    );
  }
  lastSent.set(email, Date.now());

  const admin = getAdminSupabase();
  const found = await findUserByEmail(admin, email);
  if (found && !found.user.email_confirmed_at) {
    await sendVerificationForExistingUser(admin, { email, name: found.name });
  }
  return generic;
}
