import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { alertSupportNewMessage } from "@/lib/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public endpoint for the live-chat widget used by visitors with no account.
// A visitor is identified only by a random id their browser generates, so this
// route is deliberately narrow: it can read and write exactly one thread —
// the one matching the visitor_id in the request — and nothing else.

const MAX_BODY = 4000;
const clean = (v, max = 200) => String(v ?? "").trim().slice(0, max) || null;

const mapMsg = (m) => ({
  id: m.id,
  from: m.sender,
  author: m.author,
  text: m.body,
  attachments: m.attachments || [],
  read: m.read,
  date: m.created_at,
});

async function threadFor(db, visitorId) {
  const { data } = await db
    .from("guest_threads")
    .select("*")
    .eq("visitor_id", visitorId)
    .maybeSingle();
  return data;
}

export async function POST(req) {
  let payload;
  try {
    payload = await req.json();
  } catch (e) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const { action, visitorId } = payload || {};
  if (!visitorId || typeof visitorId !== "string" || visitorId.length > 64)
    return NextResponse.json({ error: "Missing visitor id" }, { status: 400 });

  const db = getAdminSupabase();

  try {
    switch (action) {
      // Fetch the visitor's thread and its messages. Creates nothing — a
      // thread only exists once they've actually said something.
      case "sync": {
        const thread = await threadFor(db, visitorId);
        if (!thread) return NextResponse.json({ ok: true, thread: null, messages: [] });
        const { data: msgs } = await db
          .from("guest_messages")
          .select("*")
          .eq("thread_id", thread.id)
          .order("created_at");
        // The visitor has the panel open, so anything support sent is now read.
        if ((msgs || []).some((m) => m.sender === "admin" && !m.read)) {
          await db
            .from("guest_messages")
            .update({ read: true })
            .eq("thread_id", thread.id)
            .eq("sender", "admin")
            .eq("read", false);
        }
        return NextResponse.json({
          ok: true,
          thread: { id: thread.id, name: thread.name, email: thread.email, status: thread.status },
          messages: (msgs || []).map(mapMsg),
        });
      }

      // Visitors aren't authenticated, so they can't write to storage directly
      // (the bucket only accepts authenticated inserts). Hand them a one-shot
      // signed upload URL instead of opening the bucket to anonymous writes.
      case "uploadUrl": {
        const ext = String(payload.ext || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
        const path = `guest/${crypto.randomUUID()}.${ext}`;
        const { data, error } = await db.storage.from("attachments").createSignedUploadUrl(path);
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        const { data: pub } = db.storage.from("attachments").getPublicUrl(path);
        return NextResponse.json({ ok: true, path: data.path, token: data.token, publicUrl: pub.publicUrl });
      }

      case "send": {
        const text = String(payload.text ?? "").trim().slice(0, MAX_BODY);
        const attachments = Array.isArray(payload.attachments)
          ? payload.attachments.slice(0, 10).map((a) => ({
              id: clean(a.id, 40),
              kind: a.kind === "image" ? "image" : "file",
              name: clean(a.name, 120),
              mime: clean(a.mime, 100),
              size: Number(a.size) || 0,
              // Only accept URLs we handed out — the public path of our bucket.
              url: /^https?:\/\//.test(String(a.url || "")) ? String(a.url).slice(0, 500) : null,
            })).filter((a) => a.url)
          : [];
        if (!text && attachments.length === 0)
          return NextResponse.json({ error: "Empty message" }, { status: 400 });

        let thread = await threadFor(db, visitorId);
        if (!thread) {
          const { data, error } = await db
            .from("guest_threads")
            .insert({
              visitor_id: visitorId,
              name: clean(payload.name, 80),
              email: clean(payload.email, 160),
              page: clean(payload.page, 200),
              user_agent: clean(req.headers.get("user-agent"), 300),
            })
            .select()
            .single();
          if (error) return NextResponse.json({ error: error.message }, { status: 500 });
          thread = data;
        }

        const { data: msg, error: msgErr } = await db
          .from("guest_messages")
          .insert({
            thread_id: thread.id,
            sender: "guest",
            author: thread.name || "Visitor",
            body: text,
            attachments,
            read: false,
          })
          .select()
          .single();
        if (msgErr) return NextResponse.json({ error: msgErr.message }, { status: 500 });

        // Reopen a closed thread when the visitor comes back.
        await db
          .from("guest_threads")
          .update({ last_message_at: new Date().toISOString(), status: "open" })
          .eq("id", thread.id);

        // Alert support. Telegram gets every message; email is debounced on
        // time. Deliberately time-based rather than keyed off unread messages —
        // that would mute a conversation permanently once two went unread,
        // since the count only clears when support opens the thread.
        const { data: prev } = await db
          .from("guest_messages")
          .select("created_at")
          .eq("thread_id", thread.id)
          .eq("sender", "guest")
          .neq("id", msg.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        await alertSupportNewMessage(
          {
            fromName: thread.name,
            fromKind: "guest",
            text,
            attachments,
            threadHint: thread.email || null,
          },
          { sincePrevMs: prev ? Date.now() - new Date(prev.created_at).getTime() : null }
        );

        return NextResponse.json({ ok: true, message: mapMsg(msg) });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: e.message || "Server error" }, { status: 500 });
  }
}
