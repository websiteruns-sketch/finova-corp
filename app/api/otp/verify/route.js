import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { verifyOtpServer } from "@/lib/otpServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Verifies a transfer OTP for the signed-in member. Server-side so an
// admin-generated code's 15-minute expiry can't be bypassed by the client.
export async function POST(req) {
  const supa = getServerSupabase();
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch (e) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const ok = await verifyOtpServer(body?.code);
  return NextResponse.json({ ok });
}
