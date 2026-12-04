import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { allowedKeys, applicantName, DOCS, validateApplication } from "@/lib/application";
import { telegramNewApplication } from "@/lib/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The applicant's side of the account application (phases 2–3). Members can
// read their own row directly, but every write comes through here so it can be
// validated and so they can never set their own application stage.

const EDITABLE = ["in_progress", "info_requested"];
const BUCKET = "kyc";
const MAX_DOCS = 20;

async function currentUser() {
  const supa = getServerSupabase();
  const {
    data: { user },
  } = await supa.auth.getUser();
  return user;
}

const json = (body, status = 200) => NextResponse.json(body, { status });

// Keep only known fields, as short strings / string arrays / booleans.
function clean(accountType, input) {
  const keys = allowedKeys(accountType);
  const out = {};
  for (const [k, v] of Object.entries(input || {})) {
    if (!keys.has(k)) continue;
    if (Array.isArray(v)) out[k] = v.slice(0, 20).map((x) => String(x).slice(0, 60));
    else if (typeof v === "boolean") out[k] = v;
    else if (v == null) out[k] = "";
    else out[k] = String(v).slice(0, k === "pepDetails" || k === "countries" ? 1000 : 200);
  }
  return out;
}

async function signDocs(admin, docs) {
  return Promise.all(
    (docs || []).map(async (d) => {
      const { data } = await admin.storage.from(BUCKET).createSignedUrl(d.path, 60 * 60);
      return { ...d, url: data?.signedUrl || null };
    })
  );
}

async function load(admin, userId) {
  const [{ data: profile }, { data: app }] = await Promise.all([
    admin.from("profiles").select("application_stage,application_note,status,name,email").eq("id", userId).maybeSingle(),
    admin.from("kyc_applications").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  return { profile, app };
}

export async function GET() {
  const user = await currentUser();
  if (!user) return json({ ok: false, error: "Unauthorized" }, 401);
  const admin = getAdminSupabase();
  const { profile, app } = await load(admin, user.id);
  if (!profile) return json({ ok: false, error: "Not found" }, 404);
  return json({
    ok: true,
    stage: profile.application_stage,
    note: profile.application_note,
    accountType: app?.account_type || "individual",
    data: app?.data || {},
    documents: await signDocs(admin, app?.documents),
  });
}

export async function POST(req) {
  const user = await currentUser();
  if (!user) return json({ ok: false, error: "Unauthorized" }, 401);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "Bad request" }, 400);
  }

  const admin = getAdminSupabase();
  const { profile, app } = await load(admin, user.id);
  if (!profile) return json({ ok: false, error: "Not found" }, 404);
  if (!EDITABLE.includes(profile.application_stage)) {
    return json({ ok: false, error: "This application can no longer be changed." }, 409);
  }

  const accountType = app?.account_type || "individual";
  let data = app?.data || {};
  let documents = app?.documents || [];

  const save = async (patch = {}) => {
    const row = { user_id: user.id, account_type: accountType, data, documents, updated_at: new Date().toISOString(), ...patch };
    const { error } = await admin.from("kyc_applications").upsert(row);
    if (error) throw error;
  };

  try {
    switch (body.action) {
      // Merge answers from one step.
      case "save": {
        data = { ...data, ...clean(accountType, body.data) };
        await save();
        return json({ ok: true, data });
      }

      // Record a file the member just uploaded to their own folder.
      case "addDocument": {
        const d = body.document || {};
        const path = String(d.path || "");
        if (!DOCS[d.type] || !path.startsWith(`${user.id}/`) || path.includes("..")) {
          return json({ ok: false, error: "Invalid document" }, 400);
        }
        if (documents.length >= MAX_DOCS) return json({ ok: false, error: "Too many documents" }, 400);
        // One file per document type: replacing removes the old one.
        const old = documents.filter((x) => x.type === d.type);
        if (old.length) await admin.storage.from(BUCKET).remove(old.map((x) => x.path)).catch(() => {});
        documents = [
          ...documents.filter((x) => x.type !== d.type),
          {
            id: crypto.randomUUID(),
            type: d.type,
            path,
            name: String(d.name || "document").slice(0, 120),
            mime: String(d.mime || "").slice(0, 60),
            size: Number(d.size) || 0,
            uploadedAt: new Date().toISOString(),
          },
        ];
        await save();
        return json({ ok: true, documents: await signDocs(admin, documents) });
      }

      case "removeDocument": {
        const doc = documents.find((x) => x.id === body.id);
        if (doc) await admin.storage.from(BUCKET).remove([doc.path]).catch(() => {});
        documents = documents.filter((x) => x.id !== body.id);
        await save();
        return json({ ok: true, documents: await signDocs(admin, documents) });
      }

      // The app PIN is set during the application, written straight to the
      // profile so it never sits in the form data.
      case "setPin": {
        const pin = String(body.pin || "");
        if (!/^\d{4}$/.test(pin) || /^(\d)\1{3}$/.test(pin) || ["1234", "4321", "0123"].includes(pin)) {
          return json({ ok: false, error: "weakPin" }, 400);
        }
        await admin.from("profiles").update({ pin }).eq("id", user.id);
        data = { ...data, pinSet: true };
        await save();
        return json({ ok: true, data });
      }

      case "submit": {
        data = { ...data, ...clean(accountType, body.data) };
        const problems = validateApplication(accountType, data, documents);
        const signature = String(data.signature || "").trim();
        if (problems.length) return json({ ok: false, error: "incomplete", problems }, 400);
        // The withdrawal PIN is issued by an admin after approval — members
        // don't set one during the application.
        if (!data.declAccurate || !data.declConsent || !data.declTerms || signature.length < 3) {
          return json({ ok: false, error: "declarations" }, 400);
        }

        const now = new Date().toISOString();
        await save({ submitted_at: now });
        const name = applicantName(accountType, data) || profile.name;
        const resubmitted = profile.application_stage === "info_requested";
        await admin
          .from("profiles")
          .update({
            name,
            tier: accountType === "corporate" ? "Business" : "Personal",
            application_stage: "submitted",
            application_note: null,
          })
          .eq("id", user.id);

        await admin.from("notifications").insert({
          user_id: user.id,
          type: "info",
          title: resubmitted ? "Application updated" : "Application submitted",
          body: "Thanks — our team is reviewing your application and documents. This usually takes 24–48 hours.",
          read: false,
        });
        await admin.from("activity").insert({
          user_id: user.id,
          kind: "profile",
          title: resubmitted ? "Resubmitted account application" : "Submitted account application",
          detail: `${accountType === "corporate" ? "Corporate" : "Personal"} · ${documents.length} document(s)`,
          status: "pending",
          meta: {},
        });
        await telegramNewApplication({ name, email: profile.email, accountType, userId: user.id }).catch(() => {});
        return json({ ok: true });
      }

      default:
        return json({ ok: false, error: "Unknown action" }, 400);
    }
  } catch (e) {
    console.error("[application]", body.action, e?.message);
    return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
  }
}
