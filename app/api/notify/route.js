import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { alertSupportNewMessage } from "@/lib/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Members write their support messages straight to the database through RLS,
// so there's no server hook to hang an email off. The app pings this route
// afterwards instead.
//
// Nothing in the request body is trusted or sent anywhere: the route
// identifies the caller from their session and reads their own latest message
// back out of the database. The worst a forged call can do is re-send an email
// about a message the caller genuinely wrote.
export async function POST() {
  const supa = getServerSupabase();
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = getAdminSupabase();

  const { data: latest } = await admin
    .from("messages")
    .select("body,attachments,created_at")
    .eq("user_id", user.id)
    .eq("sender", "user")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!latest) return NextResponse.json({ ok: true, sent: false });

  // Telegram gets every message; email is debounced on time. Deliberately not
  // keyed off unread count — that would mute a member permanently once two of
  // their messages went unseen, since it only clears when support opens the
  // thread.
  const { data: prev } = await admin
    .from("messages")
    .select("created_at")
    .eq("user_id", user.id)
    .eq("sender", "user")
    .lt("created_at", latest.created_at)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: profile } = await admin
    .from("profiles")
    .select("name,email")
    .eq("id", user.id)
    .maybeSingle();

  const result = await alertSupportNewMessage(
    {
      fromName: profile?.name || profile?.email || "A member",
      fromKind: "member",
      text: latest.body,
      attachments: latest.attachments || [],
      threadHint: profile?.email || null,
    },
    { sincePrevMs: prev ? Date.now() - new Date(prev.created_at).getTime() : null }
  );

  return NextResponse.json({ ok: true, ...result });
}
