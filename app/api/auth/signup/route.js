import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const META_KEYS = ["accountType", "firstName", "lastName", "companyName", "country", "phone", "language"];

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

  const meta = {};
  for (const k of META_KEYS) {
    if (body.meta?.[k] != null) meta[k] = String(body.meta[k]).slice(0, 200);
  }

  const admin = getAdminSupabase();

  // Step 1: create the auth user (auto-confirmed, no verification email).
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, ...meta },
  });
  if (createErr) {
    const exists = /already|registered|exists/i.test(createErr.message);
    console.error("[signup] createUser failed:", createErr.message);
    return NextResponse.json(
      {
        ok: false,
        exists,
        error: exists
          ? "An account with this email already exists. Please sign in."
          : createErr.message,
      },
      { status: exists ? 409 : 400 }
    );
  }
  const uid = created.user.id;

  // Step 2: guarantee the profile row exists. The handle_new_user trigger
  // normally handles this, but if it was never installed on this database
  // (or it fired and then something cleaned it up), the member would stay
  // invisible to the admin panel and stuck on the splash screen. Try an
  // insert, and fall back to an update if the trigger beat us to it.
  const profileRow = { id: uid, email, name };
  const { error: insertErr } = await admin.from("profiles").insert(profileRow);
  if (insertErr && !/duplicate|conflict|already/i.test(insertErr.message)) {
    console.error("[signup] profile insert failed:", insertErr.message);
    // Roll the auth user back so they can retry cleanly.
    await admin.auth.admin.deleteUser(uid).catch(() => {});
    return NextResponse.json(
      { ok: false, error: `Profile could not be created: ${insertErr.message}` },
      { status: 500 }
    );
  }
  if (insertErr) {
    // Row already existed (from the trigger) — update the name/email to match.
    const { error: updateErr } = await admin
      .from("profiles")
      .update({ email, name })
      .eq("id", uid);
    if (updateErr) {
      console.error("[signup] profile update failed:", updateErr.message);
    }
  }

  // Step 3: verify the row is really there before we tell the client it's ok.
  const { data: check } = await admin.from("profiles").select("id").eq("id", uid).maybeSingle();
  if (!check) {
    console.error("[signup] profile verification failed — row missing after insert");
    await admin.auth.admin.deleteUser(uid).catch(() => {});
    return NextResponse.json(
      { ok: false, error: "Profile could not be saved. Check the Supabase schema." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, userId: uid });
}
