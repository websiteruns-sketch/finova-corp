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
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, ...meta },
  });

  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return NextResponse.json(
      {
        ok: false,
        exists,
        error: exists
          ? "An account with this email already exists. Please sign in."
          : error.message,
      },
      { status: exists ? 409 : 400 }
    );
  }

  // The handle_new_user trigger normally creates the profile row, but make
  // sure it exists even when the trigger wasn't installed in this database.
  // Without a profile row the member stays stuck on the splash screen and
  // never shows up in the admin members list.
  const uid = data.user.id;
  const { error: profErr } = await admin.from("profiles").upsert(
    { id: uid, email, name },
    { onConflict: "id", ignoreDuplicates: false }
  );
  if (profErr) {
    console.error("[signup] profile upsert failed:", profErr.message);
  }

  return NextResponse.json({ ok: true, userId: uid });
}
