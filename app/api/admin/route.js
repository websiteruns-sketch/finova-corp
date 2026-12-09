import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/adminAuth";
import { LANGUAGES, normalizeLocale } from "@/lib/i18n";
import { emailMemberReply, emailGuestReply, emailMemberNotification } from "@/lib/email";
import { generateOtp, activeOtps, OTP_TTL_MS } from "@/lib/otpServer";
import { mapUser, mapTx, buildAccountRow, newCardNumber, newCvv, FRAUD_REASON } from "@/lib/map";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const money = (amt, cur) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: cur }).format(amt);

// Writes the in-app notification and emails it. Every admin action that tells
// a member something goes through here, so this is the one place that decides
// whether they hear about it outside the app. Pass { email: false } where the
// caller sends a better-worded mail of its own.
async function notify(admin, userId, type, title, body, { email = true } = {}) {
  await admin.from("notifications").insert({ user_id: userId, type, title, body, read: false });
  if (!email) return;
  const { data: p } = await admin
    .from("profiles")
    .select("email,name")
    .eq("id", userId)
    .maybeSingle();
  if (p?.email) await emailMemberNotification({ to: p.email, name: p.name, title, body, type });
}

// Admin-side entry in the member's activity trail, so the audit log shows both
// what the member did and what support did in response.
async function logActivity(admin, userId, entry) {
  await admin.from("activity").insert({
    user_id: userId,
    kind: entry.kind || "info",
    title: entry.title,
    detail: entry.detail || null,
    amount: entry.amount == null ? null : entry.amount,
    currency: entry.currency || null,
    method: entry.method || null,
    status: entry.status || "info",
    meta: entry.meta || {},
  });
}

// Transactions awaiting a decision hold funds out of `available`; the balance
// only moves when an admin approves.
const PENDING_STATUSES = ["pending", "processing"];

// Languages an admin may assign to a member (mirrors lib/i18n LANGUAGES).
const LOCALES = LANGUAGES.map((l) => l.locale);

// Transactions are ordered by created_at everywhere in the app, so backdating
// is simply a matter of writing that column — every list, day grouping and
// statement re-sorts itself. Returns an ISO string, or null if unusable.
function parseBackdate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  // Guard against a mistyped year putting a row somewhere absurd.
  const year = d.getUTCFullYear();
  if (year < 1970 || year > 2100) return null;
  return d.toISOString();
}

export async function POST(req) {
  // Authorize: caller must be a signed-in, allow-listed admin.
  const supa = getServerSupabase();
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const admin = getAdminSupabase();
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const { action, payload = {} } = body;

  try {
    switch (action) {
      /* ----- read ----- */
      case "listUsers": {
        const { data: profiles, error: profErr } = await admin
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });
        if (profErr) {
          console.error("[admin.listUsers] profiles query failed:", profErr.message);
          return NextResponse.json(
            { error: `Profiles table error: ${profErr.message}` },
            { status: 500 }
          );
        }
        const { data: accounts } = await admin
          .from("accounts")
          .select("id,user_id,currency,balance");
        const byUser = {};
        (accounts || []).forEach((a) => {
          (byUser[a.user_id] = byUser[a.user_id] || []).push(a);
        });
        const users = (profiles || []).map((p) => {
          const accs = byUser[p.id] || [];
          const usd = accs.find((a) => a.currency === "USD") || accs[0];
          return {
            id: p.id,
            name: p.name,
            email: p.email,
            avatar: p.avatar_url || null,
            status: p.status,
            applicationStage: p.application_stage || "complete",
            txSuspended: p.tx_suspended,
            accountCount: accs.length,
            usdBalance: usd ? Number(usd.balance) : null,
            usdCurrency: usd ? usd.currency : "USD",
          };
        });
        const { count: pendingTx } = await admin
          .from("transactions")
          .select("*", { count: "exact", head: true })
          .in("status", PENDING_STATUSES);
        return NextResponse.json({ ok: true, users, pendingTx: pendingTx || 0 });
      }

      case "getUser": {
        const id = payload.userId;
        const [p, a, c, t, m, n, act] = await Promise.all([
          admin.from("profiles").select("*").eq("id", id).maybeSingle(),
          admin.from("accounts").select("*").eq("user_id", id).order("created_at"),
          admin.from("cards").select("*").eq("user_id", id).order("created_at"),
          admin.from("transactions").select("*").eq("user_id", id).order("created_at", { ascending: false }),
          admin.from("messages").select("*").eq("user_id", id).order("created_at"),
          admin.from("notifications").select("*").eq("user_id", id).order("created_at", { ascending: false }),
          admin.from("activity").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(300),
        ]);
        if (!p.data) return NextResponse.json({ error: "Not found" }, { status: 404 });
        const full = mapUser(p.data, a.data, c.data, t.data, m.data, n.data, act.data);
        full.password = "••••••"; // never expose; admin can reset it
        // KYC application + short-lived links to the private documents.
        const { data: kyc } = await admin.from("kyc_applications").select("*").eq("user_id", id).maybeSingle();
        if (kyc) {
          const docs = await Promise.all(
            (kyc.documents || []).map(async (d) => {
              const { data: signed } = await admin.storage.from("kyc").createSignedUrl(d.path, 60 * 30);
              return { ...d, url: signed?.signedUrl || null };
            })
          );
          full.application = {
            accountType: kyc.account_type,
            data: kyc.data || {},
            documents: docs,
            submittedAt: kyc.submitted_at,
            reviewedAt: kyc.reviewed_at,
            reviewNote: kyc.review_note,
          };
        }
        return NextResponse.json({ ok: true, user: full });
      }

      // Every transaction on the platform, newest first, with the member and
      // account it belongs to attached.
      case "listTransactions": {
        const status = payload.status || "pending";
        const limit = Math.min(Number(payload.limit) || 200, 500);
        let q = admin.from("transactions").select("*").order("created_at", { ascending: false }).limit(limit);
        if (status === "pending") q = q.in("status", PENDING_STATUSES);
        else if (status !== "all") q = q.eq("status", status);
        const { data: txs, error: txErr } = await q;
        if (txErr) return NextResponse.json({ error: txErr.message }, { status: 500 });

        const userIds = [...new Set((txs || []).map((t) => t.user_id))];
        const accIds = [...new Set((txs || []).map((t) => t.account_id).filter(Boolean))];
        const [profs, accs, pending] = await Promise.all([
          userIds.length
            ? admin.from("profiles").select("id,name,email,avatar_url").in("id", userIds)
            : Promise.resolve({ data: [] }),
          accIds.length
            ? admin.from("accounts").select("id,label,currency").in("id", accIds)
            : Promise.resolve({ data: [] }),
          admin.from("transactions").select("*", { count: "exact", head: true }).in("status", PENDING_STATUSES),
        ]);
        const profById = Object.fromEntries((profs.data || []).map((p) => [p.id, p]));
        const accById = Object.fromEntries((accs.data || []).map((a) => [a.id, a]));

        const transactions = (txs || []).map((t) => {
          const p = profById[t.user_id];
          const a = accById[t.account_id];
          return {
            ...mapTx(t),
            userId: t.user_id,
            user: p ? { id: p.id, name: p.name, email: p.email, avatar: p.avatar_url || null } : null,
            account: a ? { id: a.id, label: a.label, currency: a.currency } : null,
          };
        });
        return NextResponse.json({ ok: true, transactions, pendingCount: pending.count || 0 });
      }

      case "approveTransaction":
      case "rejectTransaction": {
        const approving = action === "approveTransaction";
        const { txId, reason } = payload;
        const { data: tx } = await admin.from("transactions").select("*").eq("id", txId).maybeSingle();
        if (!tx) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
        if (!PENDING_STATUSES.includes(tx.status))
          return NextResponse.json({ error: `This transaction is already ${tx.status}.` }, { status: 400 });

        const amt = Number(tx.amount);
        // "pending" transfers hold the amount out of `available` only; older
        // "processing" wires were already taken off the balance as well.
        const held = tx.status === "pending";
        const { data: acc } = tx.account_id
          ? await admin.from("accounts").select("*").eq("id", tx.account_id).maybeSingle()
          : { data: null };

        if (acc) {
          const balance = Number(acc.balance);
          const available = Number(acc.available);
          if (approving) {
            if (tx.dir === "debit" && held) {
              await admin.from("accounts").update({ balance: balance - amt }).eq("id", acc.id);
            } else if (tx.dir === "credit") {
              await admin
                .from("accounts")
                .update({ balance: balance + amt, available: available + amt })
                .eq("id", acc.id);
            }
          } else if (tx.dir === "debit") {
            // Release the hold — and the balance too if it was already taken.
            await admin
              .from("accounts")
              .update({ balance: held ? balance : balance + amt, available: available + amt })
              .eq("id", acc.id);
          }
        }

        await admin
          .from("transactions")
          .update({ status: approving ? "completed" : "rejected" })
          .eq("id", txId);

        const label = `${tx.title} · ${money(amt, tx.currency)}`;
        if (approving) {
          await notify(admin, tx.user_id, tx.dir === "credit" ? "credit" : "debit", "Transfer approved", label);
        } else {
          await notify(
            admin,
            tx.user_id,
            "security",
            "Transfer declined",
            `${label}${reason ? ` — ${reason}` : ""}. Any held funds have been returned to your balance.`
          );
        }
        await logActivity(admin, tx.user_id, {
          kind: "transfer",
          title: approving ? "Transfer approved by support" : "Transfer declined by support",
          detail: reason ? `${tx.title} — ${reason}` : tx.title,
          amount: amt,
          currency: tx.currency,
          method: tx.method,
          status: approving ? "success" : "failed",
        });
        return NextResponse.json({ ok: true });
      }

      /* ----- support inbox: member threads + guest (no account) threads ----- */

      // One list covering both kinds of conversation. "Awaiting reply" means
      // the last message came from them — that's the signal support acts on,
      // and it works the same for members and visitors.
      case "listThreads": {
        const [msgs, guestThreads] = await Promise.all([
          admin.from("messages").select("*").order("created_at", { ascending: false }).limit(2000),
          admin.from("guest_threads").select("*").order("last_message_at", { ascending: false }).limit(200),
        ]);

        // Latest message per member.
        const latestByUser = {};
        (msgs.data || []).forEach((m) => {
          if (!latestByUser[m.user_id]) latestByUser[m.user_id] = m;
        });
        const userIds = Object.keys(latestByUser);
        const { data: profs } = userIds.length
          ? await admin.from("profiles").select("id,name,email,avatar_url,status").in("id", userIds)
          : { data: [] };
        const profById = Object.fromEntries((profs || []).map((p) => [p.id, p]));

        const memberThreads = userIds
          .filter((id) => profById[id])
          .map((id) => {
            const m = latestByUser[id];
            const p = profById[id];
            return {
              kind: "member",
              id,
              userId: id,
              name: p.name || p.email,
              email: p.email,
              avatar: p.avatar_url || null,
              memberStatus: p.status,
              lastText: m.body || "(attachment)",
              lastFrom: m.sender,
              lastAt: m.created_at,
              awaitingReply: m.sender === "user",
            };
          });

        // Latest message per guest thread.
        const gIds = (guestThreads.data || []).map((t) => t.id);
        const { data: gMsgs } = gIds.length
          ? await admin
              .from("guest_messages")
              .select("*")
              .in("thread_id", gIds)
              .order("created_at", { ascending: false })
              .limit(2000)
          : { data: [] };
        const latestByThread = {};
        (gMsgs || []).forEach((m) => {
          if (!latestByThread[m.thread_id]) latestByThread[m.thread_id] = m;
        });

        const guests = (guestThreads.data || []).map((t) => {
          const m = latestByThread[t.id];
          return {
            kind: "guest",
            id: t.id,
            name: t.name || "Visitor",
            email: t.email || null,
            page: t.page,
            status: t.status,
            lastText: m ? m.body || "(attachment)" : "",
            lastFrom: m ? m.sender : null,
            lastAt: m ? m.created_at : t.created_at,
            awaitingReply: m ? m.sender === "guest" : false,
          };
        });

        const threads = [...memberThreads, ...guests].sort(
          (a, b) => new Date(b.lastAt) - new Date(a.lastAt)
        );
        return NextResponse.json({
          ok: true,
          threads,
          awaiting: threads.filter((t) => t.awaitingReply).length,
        });
      }

      case "getThread": {
        const { kind, id } = payload;
        if (kind === "guest") {
          const [{ data: t }, { data: m }] = await Promise.all([
            admin.from("guest_threads").select("*").eq("id", id).maybeSingle(),
            admin.from("guest_messages").select("*").eq("thread_id", id).order("created_at"),
          ]);
          if (!t) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
          await admin.from("guest_messages").update({ read: true }).eq("thread_id", id).eq("sender", "guest");
          return NextResponse.json({
            ok: true,
            thread: {
              kind: "guest",
              id: t.id,
              name: t.name || "Visitor",
              email: t.email,
              page: t.page,
              userAgent: t.user_agent,
              status: t.status,
              createdAt: t.created_at,
            },
            messages: (m || []).map((x) => ({
              id: x.id,
              from: x.sender,
              author: x.author,
              text: x.body,
              attachments: x.attachments || [],
              read: x.read,
              date: x.created_at,
            })),
          });
        }

        const [{ data: p }, { data: m }] = await Promise.all([
          admin.from("profiles").select("*").eq("id", id).maybeSingle(),
          admin.from("messages").select("*").eq("user_id", id).order("created_at"),
        ]);
        if (!p) return NextResponse.json({ error: "Member not found" }, { status: 404 });
        // Opening the thread is the read receipt the member sees on their
        // own messages — same rule as guest threads above.
        await admin.from("messages").update({ read: true }).eq("user_id", id).eq("sender", "user").eq("read", false);
        return NextResponse.json({
          ok: true,
          thread: {
            kind: "member",
            id: p.id,
            userId: p.id,
            name: p.name || p.email,
            email: p.email,
            avatar: p.avatar_url || null,
            memberStatus: p.status,
            createdAt: p.created_at,
          },
          messages: (m || []).map((x) => ({
            id: x.id,
            from: x.sender,
            author: x.author,
            text: x.body,
            attachments: x.attachments || [],
            read: x.read,
            date: x.created_at,
          })),
        });
      }

      case "replyGuest": {
        const { threadId, text = "", attachments = [] } = payload;
        const t = String(text).trim();
        if (!t && attachments.length === 0)
          return NextResponse.json({ error: "Empty message" }, { status: 400 });
        const { data: thread } = await admin
          .from("guest_threads")
          .select("id")
          .eq("id", threadId)
          .maybeSingle();
        if (!thread) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
        await admin.from("guest_messages").insert({
          thread_id: threadId,
          sender: "admin",
          author: "North Wind Support",
          body: t,
          attachments,
          read: false,
        });
        await admin
          .from("guest_threads")
          .update({ last_message_at: new Date().toISOString(), status: "open" })
          .eq("id", threadId);
        const { data: gt } = await admin
          .from("guest_threads")
          .select("name,email")
          .eq("id", threadId)
          .maybeSingle();
        if (gt?.email) await emailGuestReply({ to: gt.email, name: gt.name, text: t, attachments });
        return NextResponse.json({ ok: true });
      }

      case "setGuestThreadStatus": {
        const { threadId, status } = payload;
        if (!["open", "closed"].includes(status))
          return NextResponse.json({ error: "Unknown status" }, { status: 400 });
        await admin.from("guest_threads").update({ status }).eq("id", threadId);
        return NextResponse.json({ ok: true });
      }

      // Permanently wipe a conversation. Irreversible, so it takes an explicit
      // confirm flag — a stray click on the row can't trigger it.
      case "deleteThread": {
        const { kind, id, confirm } = payload;
        if (confirm !== true)
          return NextResponse.json({ error: "Deletion not confirmed" }, { status: 400 });

        if (kind === "guest") {
          // Cascades to guest_messages via the foreign key.
          await admin.from("guest_threads").delete().eq("id", id);
        } else {
          // A member has no separate thread row — the conversation *is* the
          // rows in messages, so clear those. The profile and account stay.
          await admin.from("messages").delete().eq("user_id", id);
        }
        return NextResponse.json({ ok: true });
      }

      // Kept for backwards compatibility with anything still calling it.
      case "deleteGuestThread": {
        await admin.from("guest_threads").delete().eq("id", payload.threadId);
        return NextResponse.json({ ok: true });
      }

      // Time-limited transfer OTP codes. Generate one, read them back with
      // their live countdown; the code works for any member until it expires.
      case "generateOtp": {
        const { code, expiresAt } = await generateOtp({
          createdBy: user.email,
          note: payload.note || null,
        });
        return NextResponse.json({ ok: true, code, expiresAt, ttlMs: OTP_TTL_MS });
      }
      case "listOtps": {
        const codes = await activeOtps();
        return NextResponse.json({ ok: true, codes, ttlMs: OTP_TTL_MS });
      }

      /* ----- create member ----- */
      case "createUser": {
        const { name, email, password, avatar, openingBalance } = payload;
        const created = await admin.auth.admin.createUser({
          email: String(email).trim(),
          password,
          email_confirm: true,
          user_metadata: { name },
        });
        if (created.error) return NextResponse.json({ error: created.error.message }, { status: 400 });
        const uid = created.data.user.id;
        // The handle_new_user trigger should create the profile row, but if
        // it hasn't fired yet (or the schema wasn't applied), create it here.
        await admin.from("profiles").upsert({
          id: uid,
          email: String(email).trim(),
          name: (name || "").trim(),
          ...(avatar ? { avatar_url: avatar } : {}),
        }, { onConflict: "id" });

        const accRow = buildAccountRow(uid, { label: "USD Everyday", currency: "USD", type: "Checking", openingBalance });
        accRow.is_primary = true;
        accRow.routing = "071000013";
        const { data: acc, error: accErr } = await admin.from("accounts").insert(accRow).select().single();
        if (accErr || !acc) return NextResponse.json({ error: accErr?.message || "Failed to create account" }, { status: 500 });
        await admin.from("profiles").update({ active_account_id: acc.id }).eq("id", uid);
        const bal = Number(openingBalance) || 0;
        if (bal > 0) {
          await admin.from("transactions").insert({
            user_id: uid,
            account_id: acc.id,
            dir: "credit",
            title: "Opening deposit",
            category: "Income",
            method: "Internal",
            amount: bal,
            currency: "USD",
            status: "completed",
          });
        }
        await admin.from("messages").insert({
          user_id: uid,
          sender: "admin",
          author: "North Wind Support",
          body: `Welcome to North Wind, ${name}. Your account is ready.`,
          read: false,
        });
        return NextResponse.json({ ok: true, userId: uid });
      }

      case "updateProfile": {
        const { userId, name, email, avatar, password, locale } = payload;
        const patch = {};
        if (name !== undefined) patch.name = name;
        if (avatar !== undefined) patch.avatar_url = avatar || null;
        if (email !== undefined) patch.email = String(email).toLowerCase().trim();
        // Language / regional formatting for the member's app.
        if (locale !== undefined) {
          const lang = normalizeLocale(locale);
          if (!lang || !LOCALES.includes(lang))
            return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
          patch.locale = lang;
        }
        const authPatch = {};
        if (email !== undefined) authPatch.email = String(email).toLowerCase().trim();
        if (password) authPatch.password = password;
        if (Object.keys(authPatch).length) {
          const r = await admin.auth.admin.updateUserById(userId, authPatch);
          if (r.error) return NextResponse.json({ error: r.error.message }, { status: 400 });
        }
        if (Object.keys(patch).length) await admin.from("profiles").update(patch).eq("id", userId);
        return NextResponse.json({ ok: true });
      }

      // Permanently remove a member. Deleting the auth user cascades through
      // profiles → accounts, cards, transactions, messages, notifications and
      // activity, so nothing is left behind. There is no undo.
      case "deleteUser": {
        const { userId, confirmEmail } = payload;
        const { data: prof } = await admin
          .from("profiles")
          .select("id,email")
          .eq("id", userId)
          .maybeSingle();
        if (!prof) return NextResponse.json({ error: "Member not found" }, { status: 404 });
        // The caller must echo the member's email back — guards against
        // deleting the wrong person from a list.
        if (String(confirmEmail || "").trim().toLowerCase() !== String(prof.email || "").toLowerCase())
          return NextResponse.json(
            { error: "The email you typed doesn't match this member." },
            { status: 400 }
          );
        if (isAdminEmail(prof.email))
          return NextResponse.json({ error: "Admin accounts can't be deleted here." }, { status: 400 });

        const del = await admin.auth.admin.deleteUser(userId);
        if (del.error) return NextResponse.json({ error: del.error.message }, { status: 400 });
        // Belt and braces in case the profile row outlives the auth user.
        await admin.from("profiles").delete().eq("id", userId);
        return NextResponse.json({ ok: true });
      }

      /* ----- accounts ----- */
      case "addAccount": {
        const { userId, label, currency, type, openingBalance } = payload;
        const row = buildAccountRow(userId, { label, currency, type, openingBalance });
        const { data: acc } = await admin.from("accounts").insert(row).select().single();
        const bal = Number(openingBalance) || 0;
        if (bal > 0) {
          await admin.from("transactions").insert({
            user_id: userId,
            account_id: acc.id,
            dir: "credit",
            title: "Opening deposit",
            category: "Income",
            method: "Internal",
            amount: bal,
            currency: acc.currency,
            status: "completed",
          });
        }
        return NextResponse.json({ ok: true });
      }

      case "updateAccount": {
        const { accountId, patch } = payload;
        const db = {};
        if (patch.label !== undefined) db.label = patch.label;
        if (patch.type !== undefined) db.type = patch.type;
        // Re-denominating an account: the number stays, but the currency-
        // specific routing fields have to follow, and so do its cards and
        // past transactions, or the member sees mismatched symbols.
        if (patch.currency !== undefined) {
          const { data: acc } = await admin.from("accounts").select("*").eq("id", accountId).maybeSingle();
          if (!acc) return NextResponse.json({ error: "Account not found" }, { status: 404 });
          const cur = String(patch.currency).toUpperCase();
          if (cur !== acc.currency) {
            const fresh = buildAccountRow(acc.user_id, { label: acc.label, currency: cur, type: acc.type });
            db.currency = cur;
            db.routing = fresh.routing;
            db.iban = fresh.iban;
            db.sort_code = fresh.sort_code;
            db.gradient = fresh.gradient;
            await admin.from("cards").update({ currency: cur }).eq("account_id", accountId);
            await admin.from("transactions").update({ currency: cur }).eq("account_id", accountId);
          }
        }
        if (Object.keys(db).length) await admin.from("accounts").update(db).eq("id", accountId);
        return NextResponse.json({ ok: true });
      }

      case "setBalance": {
        const { accountId, newBalance } = payload;
        const { data: acc } = await admin.from("accounts").select("*").eq("id", accountId).single();
        if (!acc) return NextResponse.json({ error: "Account not found" }, { status: 404 });
        const val = Number(newBalance);
        const delta = val - Number(acc.balance);
        await admin.from("accounts").update({ balance: val, available: val }).eq("id", accountId);
        if (delta !== 0) {
          await admin.from("transactions").insert({
            user_id: acc.user_id,
            account_id: acc.id,
            dir: delta > 0 ? "credit" : "debit",
            title: "Balance adjustment",
            category: delta > 0 ? "Income" : "Adjustment",
            method: "Adjustment",
            amount: Math.abs(delta),
            currency: acc.currency,
            status: "completed",
          });
        }
        return NextResponse.json({ ok: true });
      }

      case "removeAccount": {
        const { userId, accountId } = payload;
        const { count } = await admin
          .from("accounts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId);
        if ((count || 0) <= 1)
          return NextResponse.json({ error: "A member must have at least one account." }, { status: 400 });
        await admin.from("accounts").delete().eq("id", accountId);
        const { data: remaining } = await admin.from("accounts").select("id").eq("user_id", userId).limit(1);
        if (remaining && remaining[0])
          await admin.from("profiles").update({ active_account_id: remaining[0].id }).eq("id", userId);
        return NextResponse.json({ ok: true });
      }

      /* ----- transactions ----- */
      case "addTransaction": {
        const { userId, accountId, dir, title, amount, method, category, cardId, date } = payload;
        const amt = Number(amount);
        if (!(amt > 0)) return NextResponse.json({ error: "Enter a valid amount" }, { status: 400 });
        // Optional backdate — omit it and the column default (now) applies.
        const backdate = parseBackdate(date);
        if (date && !backdate)
          return NextResponse.json({ error: "That date isn't valid." }, { status: 400 });
        let card = null;
        if (cardId) {
          const r = await admin.from("cards").select("*").eq("id", cardId).single();
          card = r.data;
        }
        const accId = card ? card.account_id : accountId;
        const { data: acc } = await admin.from("accounts").select("*").eq("id", accId).single();
        if (!acc) return NextResponse.json({ error: "Account not found" }, { status: 404 });
        const usedDir = dir || (card ? "debit" : "credit");
        const usedMethod = card ? "Card" : method || "Internal";
        const delta = usedDir === "credit" ? amt : -amt;
        await admin
          .from("accounts")
          .update({ balance: Number(acc.balance) + delta, available: Number(acc.available) + delta })
          .eq("id", acc.id);
        if (card) {
          const nextSpent = Math.max(0, Number(card.spent) + (usedDir === "debit" ? amt : -amt));
          await admin.from("cards").update({ spent: nextSpent }).eq("id", card.id);
        }
        await admin.from("transactions").insert({
          user_id: userId,
          account_id: acc.id,
          card_id: card ? card.id : null,
          dir: usedDir,
          title: title || (card ? "Card purchase" : usedDir === "credit" ? "Deposit" : "Payment"),
          category: category || (card ? "Shopping" : usedDir === "credit" ? "Income" : "Payment"),
          method: usedMethod,
          amount: amt,
          currency: acc.currency,
          status: "completed",
          ...(backdate ? { created_at: backdate } : {}),
        });
        await notify(
          admin,
          userId,
          card ? "card" : usedDir === "credit" ? "credit" : "debit",
          card ? "Card payment" : usedDir === "credit" ? "Money received" : "Payment posted",
          `${title || (card ? "Card purchase" : usedDir === "credit" ? "Deposit" : "Payment")} · ${money(amt, acc.currency)}`
        );
        return NextResponse.json({ ok: true });
      }

      // Post many transactions at once (the admin "Generate transactions"
      // tool). Same rules as addTransaction — completed, balance moves, card
      // spend moves — but the account is updated once with the net amount and
      // the member gets one summary notification instead of one per row.
      case "addTransactionsBulk": {
        const { userId, accountId, items, notifyMember = true } = payload;
        if (!Array.isArray(items) || items.length === 0)
          return NextResponse.json({ error: "Nothing to post." }, { status: 400 });
        if (items.length > 500)
          return NextResponse.json({ error: "Post at most 500 transactions at a time." }, { status: 400 });

        const { data: acc } = await admin.from("accounts").select("*").eq("id", accountId).eq("user_id", userId).single();
        if (!acc) return NextResponse.json({ error: "Account not found" }, { status: 404 });

        // Only cards on this account may be charged.
        const { data: cards } = await admin.from("cards").select("*").eq("user_id", userId).eq("account_id", acc.id);
        const cardById = new Map((cards || []).map((c) => [c.id, c]));

        const rows = [];
        const cardDelta = new Map();
        let net = 0;
        for (const [i, it] of items.entries()) {
          const amt = Math.round(Number(it.amount) * 100) / 100;
          if (!(amt > 0)) return NextResponse.json({ error: `Row ${i + 1}: enter a valid amount.` }, { status: 400 });
          const dir = it.dir === "credit" ? "credit" : "debit";
          const when = parseBackdate(it.date);
          if (it.date && !when) return NextResponse.json({ error: `Row ${i + 1}: that date isn't valid.` }, { status: 400 });
          const card = it.cardId ? cardById.get(it.cardId) : null;
          if (it.cardId && !card) return NextResponse.json({ error: `Row ${i + 1}: that card isn't on this account.` }, { status: 400 });

          net += dir === "credit" ? amt : -amt;
          if (card) cardDelta.set(card.id, (cardDelta.get(card.id) || 0) + (dir === "debit" ? amt : -amt));
          rows.push({
            user_id: userId,
            account_id: acc.id,
            card_id: card ? card.id : null,
            dir,
            title: String(it.title || (dir === "credit" ? "Deposit" : "Payment")).slice(0, 140),
            category: String(it.category || (dir === "credit" ? "Income" : "Payment")).slice(0, 40),
            method: card ? "Card" : String(it.method || "Internal").slice(0, 40),
            amount: amt,
            currency: acc.currency,
            status: "completed",
            ...(when ? { created_at: when } : {}),
          });
        }

        const ins = await admin.from("transactions").insert(rows);
        if (ins.error) return NextResponse.json({ error: ins.error.message }, { status: 400 });

        net = Math.round(net * 100) / 100;
        await admin
          .from("accounts")
          .update({ balance: Number(acc.balance) + net, available: Number(acc.available) + net })
          .eq("id", acc.id);
        for (const [cid, delta] of cardDelta) {
          const c = cardById.get(cid);
          await admin.from("cards").update({ spent: Math.max(0, Number(c.spent) + delta) }).eq("id", cid);
        }

        if (notifyMember) {
          await notify(
            admin,
            userId,
            "info",
            "Account activity updated",
            `${rows.length} transaction${rows.length === 1 ? "" : "s"} posted to ${acc.label} · net ${net >= 0 ? "+" : "−"}${money(Math.abs(net), acc.currency)}`,
            { email: false }
          );
        }
        return NextResponse.json({ ok: true, count: rows.length, net, balance: Number(acc.balance) + net });
      }

      // Move an existing transaction to a different date. Only the timestamp
      // changes — amounts and balances are left exactly as they are.
      case "setTransactionDate": {
        const { txId, date } = payload;
        const backdate = parseBackdate(date);
        if (!backdate) return NextResponse.json({ error: "That date isn't valid." }, { status: 400 });
        const { data: tx } = await admin
          .from("transactions")
          .select("*")
          .eq("id", txId)
          .maybeSingle();
        if (!tx) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });

        await admin.from("transactions").update({ created_at: backdate }).eq("id", txId);
        await logActivity(admin, tx.user_id, {
          kind: "profile",
          title: "Transaction date changed by support",
          detail: `${tx.title} moved from ${new Date(tx.created_at).toISOString().slice(0, 10)} to ${backdate.slice(0, 10)}`,
          amount: Number(tx.amount),
          currency: tx.currency,
          method: tx.method,
          status: "info",
        });
        return NextResponse.json({ ok: true });
      }

      /* ----- cards ----- */
      case "addCard": {
        const { userId, label, network, currency, limit } = payload;
        const cur = currency || "USD";
        const { data: accs } = await admin.from("accounts").select("*").eq("user_id", userId);
        const acc = (accs || []).find((a) => a.currency === cur) || (accs || [])[0];
        const { data: prof } = await admin.from("profiles").select("name").eq("id", userId).single();
        await admin.from("cards").insert({
          user_id: userId,
          account_id: acc ? acc.id : null,
          label: label || "Virtual Card",
          network: network || "visa",
          number: newCardNumber(),
          exp: "09/29",
          cvv: newCvv(),
          holder: (prof?.name || "CARDHOLDER").toUpperCase(),
          frozen: false,
          gradient: "from-brand-600 to-brand-900",
          currency: cur,
          limit_amount: Number(limit) || 5000,
          spent: 0,
        });
        await notify(admin, userId, "card", "New card issued", `${label || "Virtual Card"} · ${(network || "visa").toUpperCase()}`);
        return NextResponse.json({ ok: true });
      }

      // Removing a card leaves its transactions in place — the foreign key is
      // ON DELETE SET NULL, so the spend history survives with the card
      // reference cleared. The member is told, since a card vanishing from
      // their app without explanation is alarming.
      case "deleteCard": {
        const { userId, cardId } = payload;
        const { data: card } = await admin
          .from("cards")
          .select("id,user_id,label,number,currency")
          .eq("id", cardId)
          .maybeSingle();
        if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
        if (card.user_id !== userId)
          return NextResponse.json({ error: "That card belongs to someone else." }, { status: 400 });

        await admin.from("cards").delete().eq("id", cardId);

        const last4 = String(card.number || "").replace(/\s/g, "").slice(-4);
        await notify(
          admin,
          userId,
          "card",
          "Card removed",
          `${card.label} ···· ${last4} has been removed from your account. Any transactions made on it are still in your history.`
        );
        await logActivity(admin, userId, {
          kind: "card",
          title: "Card removed by support",
          detail: `${card.label} ···· ${last4}`,
          currency: card.currency,
          status: "info",
        });
        return NextResponse.json({ ok: true });
      }

      /* ----- status ----- */
      case "approveUser": {
        await admin.from("profiles").update({ status: "active", suspend_reason: null }).eq("id", payload.userId);
        // Close an open application (ignored before migration 006).
        await admin.from("profiles").update({ application_stage: "complete", application_note: null }).eq("id", payload.userId);
        await admin.from("kyc_applications").update({ reviewed_at: new Date().toISOString() }).eq("user_id", payload.userId);
        await admin.from("messages").insert({
          user_id: payload.userId,
          sender: "admin",
          author: "North Wind Support",
          body: "Good news — your application has been approved! You now have full access to your account.",
          read: false,
        });
        await notify(admin, payload.userId, "info", "Application approved", "Welcome to North Wind — your account is now active.");
        await logActivity(admin, payload.userId, { kind: "profile", title: "Account approved by support", status: "success" });
        return NextResponse.json({ ok: true });
      }
      // Send the application back to the applicant with a note on what to fix.
      case "requestChanges": {
        const note = String(payload.note || "").trim().slice(0, 1000);
        if (!note) return NextResponse.json({ error: "Add a note for the applicant" }, { status: 400 });
        await admin
          .from("profiles")
          .update({ status: "pending", application_stage: "info_requested", application_note: note })
          .eq("id", payload.userId);
        await admin
          .from("kyc_applications")
          .update({ review_note: note, reviewed_at: new Date().toISOString() })
          .eq("user_id", payload.userId);
        await admin.from("messages").insert({
          user_id: payload.userId,
          sender: "admin",
          author: "North Wind Support",
          body: `We've reviewed your application and need a few changes before we can approve it:\n\n${note}\n\nSign in to update your application.`,
          read: false,
        });
        await notify(admin, payload.userId, "info", "Action needed on your application", note);
        await logActivity(admin, payload.userId, { kind: "profile", title: "Support requested changes to the application", detail: note, status: "pending" });
        return NextResponse.json({ ok: true });
      }

      case "suspendUser": {
        // A rejected application and a suspended account are different events
        // to be on the receiving end of, so word them differently.
        const { data: before } = await admin
          .from("profiles")
          .select("status")
          .eq("id", payload.userId)
          .maybeSingle();
        const wasPending = before?.status === "pending";
        const reason = payload.reason || FRAUD_REASON;
        await admin
          .from("profiles")
          .update({ status: "suspended", suspend_reason: reason })
          .eq("id", payload.userId);
        await notify(
          admin,
          payload.userId,
          "security",
          wasPending ? "Your application was not approved" : "Your account has been suspended",
          wasPending
            ? `We're sorry — we can't open an account for you at this time, due to ${reason}. Reply to this message if you'd like to discuss it.`
            : `Access to your account is suspended due to ${reason}. Contact support if you think this is a mistake.`
        );
        await logActivity(admin, payload.userId, {
          kind: "profile",
          title: "Account suspended by support",
          detail: reason,
          status: "blocked",
        });
        return NextResponse.json({ ok: true });
      }
      case "reinstateUser":
        await admin.from("profiles").update({ status: "active", suspend_reason: null }).eq("id", payload.userId);
        await notify(
          admin,
          payload.userId,
          "info",
          "Your account has been restored",
          "Full access to your account has been restored. Thanks for your patience."
        );
        await logActivity(admin, payload.userId, { kind: "profile", title: "Account reinstated by support", status: "success" });
        return NextResponse.json({ ok: true });

      case "suspendTransactions":
        await admin
          .from("profiles")
          .update({ tx_suspended: true, tx_suspend_reason: payload.reason || FRAUD_REASON })
          .eq("id", payload.userId);
        await notify(
          admin,
          payload.userId,
          "security",
          "Transactions temporarily suspended",
          `Outgoing transfers are paused due to ${payload.reason || FRAUD_REASON}.`
        );
        await logActivity(admin, payload.userId, {
          kind: "transfer",
          title: "Transfers suspended by support",
          detail: payload.reason || FRAUD_REASON,
          status: "blocked",
        });
        return NextResponse.json({ ok: true });
      case "reinstateTransactions":
        await admin
          .from("profiles")
          .update({ tx_suspended: false, tx_suspend_reason: null })
          .eq("id", payload.userId);
        await notify(admin, payload.userId, "info", "Transactions restored", "You can send money again. Thanks for your patience.");
        await logActivity(admin, payload.userId, { kind: "transfer", title: "Transfers restored by support", status: "success" });
        return NextResponse.json({ ok: true });

      case "changePin":
        await admin.from("profiles").update({ pin: String(payload.pin) }).eq("id", payload.userId);
        return NextResponse.json({ ok: true });

      /* ----- messaging & notifications ----- */
      case "sendMessage": {
        const { userId, text = "", attachments = [] } = payload;
        const t = String(text).trim();
        if (!t && attachments.length === 0) return NextResponse.json({ error: "Empty message" }, { status: 400 });
        await admin.from("messages").insert({
          user_id: userId,
          sender: "admin",
          author: "North Wind Support",
          body: t,
          attachments,
          read: false,
        });
        await notify(admin, userId, "message", "New message from support", t ? (t.length > 60 ? t.slice(0, 60) + "…" : t) : "Sent you an attachment", { email: false });
        const { data: recipient } = await admin
          .from("profiles")
          .select("email,name")
          .eq("id", userId)
          .maybeSingle();
        if (recipient?.email)
          await emailMemberReply({ to: recipient.email, name: recipient.name, text: t, attachments });
        return NextResponse.json({ ok: true });
      }

      case "sendNotification": {
        const { userId, title, body: nbody, type } = payload;
        const tt = String(title || "").trim();
        const bb = String(nbody || "").trim();
        if (!tt && !bb) return NextResponse.json({ error: "Enter a title or message" }, { status: 400 });
        await notify(admin, userId, type || "info", tt || "Notification", bb);
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: e.message || "Server error" }, { status: 500 });
  }
}
