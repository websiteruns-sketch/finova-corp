import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/adminAuth";
import { normalizeLocale } from "@/lib/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function randDigits(n) {
  let s = "";
  for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
  return s;
}
const group = (s) => String(s).replace(/(.{4})/g, "$1 ").trim();

// Ensure a signed-in user has at least one account (runs once after signup/login).
export async function POST() {
  const supa = getServerSupabase();
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Admins are not customers — don't create a consumer account for them.
  if (isAdminEmail(user.email)) return NextResponse.json({ ok: true, admin: true });

  const admin = getAdminSupabase();
  const { count, error: countErr } = await admin
    .from("accounts")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (countErr) console.error("[bootstrap] accounts count error:", countErr.message);
  if ((count || 0) > 0) return NextResponse.json({ ok: true, created: false });

  const { data: acc, error: accErr } = await admin
    .from("accounts")
    .insert({
      user_id: user.id,
      label: "USD Everyday",
      type: "Checking",
      currency: "USD",
      number: group(randDigits(16)),
      routing: "071000013",
      balance: 0,
      available: 0,
      gradient: "from-brand-600 to-brand-800",
      is_primary: true,
    })
    .select()
    .single();
  if (accErr) {
    console.error("[bootstrap] account insert error:", accErr.message);
    return NextResponse.json({ error: accErr.message }, { status: 500 });
  }

  // New self-service signups start as "pending" with their application open:
  // phases 2–3 (details, identity documents, PIN) happen in the app before
  // support reviews them. They also get the welcome walkthrough once approved.
  // Admin-created members never reach this branch — they already have an
  // account — so they skip both.
  const meta = user.user_metadata || {};
  const accountType = meta.accountType === "corporate" ? "corporate" : "individual";
  const prefill = {};
  for (const k of ["firstName", "lastName", "companyName"]) if (meta[k]) prefill[k] = String(meta[k]).slice(0, 200);
  if (meta.country && /^[A-Z]{2}$/.test(meta.country)) {
    prefill.country = meta.country;
    if (accountType === "corporate") prefill.incorporationCountry = meta.country;
    else prefill.nationality = meta.country;
  }
  if (meta.phone) prefill.phone = String(meta.phone).slice(0, 40);

  if (acc) {
    const { error } = await admin
      .from("profiles")
      .update({
        active_account_id: acc.id,
        status: "pending",
        application_stage: "in_progress",
        onboarded: false,
        // Language chosen on the sign-up form (Google-translated app).
        ...(normalizeLocale(meta.language) ? { locale: normalizeLocale(meta.language) } : {}),
      })
      .eq("id", user.id);
    // Database not migrated yet (006): fall back to the old pending flow.
    if (error) {
      console.error("[bootstrap] run supabase/migrations/006_kyc_onboarding.sql —", error.message);
      await admin.from("profiles").update({ active_account_id: acc.id, status: "pending" }).eq("id", user.id);
    }
  }
  await admin
    .from("kyc_applications")
    .upsert({ user_id: user.id, account_type: accountType, data: prefill }, { onConflict: "user_id", ignoreDuplicates: true });

  const { data: prof } = await admin.from("profiles").select("name").eq("id", user.id).single();
  const name = prof?.name?.trim().split(" ")[0] || "there";

  await admin.from("messages").insert({
    user_id: user.id,
    sender: "admin",
    author: "North Wind Support",
    body: `Welcome to North Wind, ${name}. Your login is ready — the next step is your account application and identity check. If anything is unclear, message us here.`,
    read: false,
  });
  await admin.from("notifications").insert({
    user_id: user.id,
    type: "info",
    title: "Complete your application",
    body: "Add your details and verify your identity to open your account.",
    read: false,
  });

  return NextResponse.json({ ok: true, created: true });
}
