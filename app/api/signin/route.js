import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { requestLocation, describeLocation } from "@/lib/geo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Records a sign-in with the country, region and city it came from.
//
// This has to be server-side: the browser can't see its own public IP, and
// anything it claimed about its location would be worthless in an audit trail.
// The caller is identified from their session cookie, so a member can only ever
// write a sign-in row for themselves.
export async function POST() {
  const supa = getServerSupabase();
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const loc = requestLocation(headers());
  const admin = getAdminSupabase();

  await admin.from("activity").insert({
    user_id: user.id,
    kind: "auth",
    title: "Signed in",
    detail: describeLocation(loc),
    status: "success",
    // Structured alongside the readable line, so this can be queried later —
    // "every sign-in from outside Nigeria", say — without parsing strings.
    meta: {
      ip: loc.ip,
      country: loc.country,
      countryName: loc.countryName,
      region: loc.region,
      city: loc.city,
      device: loc.device,
    },
  });

  return NextResponse.json({ ok: true, location: describeLocation(loc) });
}
