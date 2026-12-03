import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { emailConfigured, emailVerifyAddress } from "@/lib/email";
import { confirmLink } from "@/lib/verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Signup metadata the form may send; anything else is dropped.
// The rest of the application (phases 2–3) is collected after sign-in.
const META_KEYS = ["accountType", "firstName", "lastName", "companyName", "country", "phone", "language"];

// Create an unconfirmed account and email a verification link. The member
// can't sign in until they click it (with "Confirm email" on in Supabase).
export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const name = String(body.name || "").trim().slice(0, 120);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    return NextResponse.json({ ok: false, error: "Please fill in all required fields." }, { status: 400 });
  }

  // Without email there is no way to verify anyone — fail loudly, don't create
  // an account the person could never confirm.
  if (!emailConfigured()) {
    console.error("[signup] RESEND_API_KEY is not set — cannot send verification emails");
    return NextResponse.json(
      { ok: false, error: "Sign-ups are temporarily unavailable. Please contact support." },
      { status: 503 }
    );
  }

  const meta = {};
  for (const k of META_KEYS) {
    if (body.meta?.[k] != null) meta[k] = String(body.meta[k]).slice(0, 200);
  }

  const admin = getAdminSupabase();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "signup",
    email,
    password,
    options: { data: { name, ...meta } },
  });

  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return NextResponse.json(
      {
        ok: false,
        exists,
        error: exists
          ? "An account with this email already exists. Sign in, or resend the verification email."
          : error.message,
      },
      { status: exists ? 409 : 400 }
    );
  }

  let sent;
  try {
    sent = await emailVerifyAddress({
      to: email,
      name,
      link: confirmLink(data.properties.hashed_token, "signup"),
    });
  } catch (e) {
    console.error("[signup] could not build or send verification email", e?.message);
    sent = { ok: false };
  }

  if (!sent.ok) {
    // Roll back so the person can simply try again.
    if (data.user?.id) await admin.auth.admin.deleteUser(data.user.id).catch(() => {});
    return NextResponse.json(
      { ok: false, error: "We couldn't send the verification email. Please try again in a moment." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, email });
}
