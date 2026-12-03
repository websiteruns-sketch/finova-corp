// Server-side OTP verification. SERVER ONLY (uses the service role).
//
// A transfer code is valid if it is either:
//   · an admin-generated code that hasn't expired, or
//   · one of the static demo codes (lib/otp.js), unless disabled.
//
// Expiry has to be checked here, not in the browser — a client could always
// claim a code is still live. Set OTP_STATIC=off to accept only generated
// codes and retire the shared demo set.

import { getAdminSupabase } from "./supabase/admin";
import { OTP_CODES, OTP_LENGTH } from "./otp";

export const OTP_TTL_MS = 15 * 60 * 1000;

// The old shared demo codes are retired by default — they never expired, so
// they defeated the whole point of a time-limited code. Set OTP_STATIC=on only
// as a temporary escape hatch (e.g. no admin available to generate one).
const staticEnabled = () =>
  String(process.env.OTP_STATIC ?? "off").trim().toLowerCase() === "on";

// A 6-digit code with no leading-zero loss and no confusable all-same values.
export function randomOtp() {
  let code;
  do {
    code = String(Math.floor(Math.random() * 1_000_000)).padStart(OTP_LENGTH, "0");
  } while (/^(\d)\1+$/.test(code)); // avoid 000000, 111111, …
  return code;
}

export async function verifyOtpServer(code) {
  const c = String(code || "").trim();
  if (c.length !== OTP_LENGTH) return false;

  if (staticEnabled() && OTP_CODES.includes(c)) return true;

  const db = getAdminSupabase();
  const { data } = await db
    .from("otp_codes")
    .select("id")
    .eq("code", c)
    .gt("expires_at", new Date().toISOString())
    .limit(1);
  return Boolean(data && data.length);
}

// Create a code good for OTP_TTL_MS. Returns { code, expiresAt }.
export async function generateOtp({ createdBy, note } = {}) {
  const db = getAdminSupabase();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
  const code = randomOtp();
  await db.from("otp_codes").insert({
    code,
    expires_at: expiresAt,
    created_by: createdBy || null,
    note: note || null,
  });
  // Opportunistically tidy anything that expired over an hour ago.
  await db
    .from("otp_codes")
    .delete()
    .lt("expires_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());
  return { code, expiresAt };
}

// Codes still within their window, newest first.
export async function activeOtps() {
  const db = getAdminSupabase();
  const { data } = await db
    .from("otp_codes")
    .select("code,expires_at,created_at,created_by,note")
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: false });
  return data || [];
}
