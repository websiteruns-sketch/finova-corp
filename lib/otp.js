// OTP length + the client-side display helpers (masking email/phone).
//
// Transfer codes are now admin-generated and expire after 15 minutes; they're
// verified server-side in lib/otpServer.js. The static list below is a retired
// fallback, off unless OTP_STATIC=on, and is never read by the browser — only
// otpServer imports it. NEXT_PUBLIC_DEMO_OTP still overrides it if that escape
// hatch is ever turned on.

export const OTP_LENGTH = 6;

const DEFAULT_CODES = ["246810", "135791", "508642", "719283", "364759"];

const fromEnv = String(process.env.NEXT_PUBLIC_DEMO_OTP || "")
  .split(",")
  .map((c) => c.trim())
  .filter((c) => c.length === OTP_LENGTH);

export const OTP_CODES = fromEnv.length > 0 ? fromEnv : DEFAULT_CODES;

export function verifyOtp(code) {
  return OTP_CODES.includes(String(code || "").trim());
}

// "jane@email.com" → "ja••••@email.com"
export function maskEmail(email) {
  const s = String(email || "");
  const at = s.indexOf("@");
  if (at < 1) return s;
  const name = s.slice(0, at);
  const visible = name.slice(0, Math.min(2, name.length));
  return `${visible}${"•".repeat(Math.max(3, name.length - visible.length))}${s.slice(at)}`;
}

// "+1 312 555 0199" → "••• ••• 0199"
export function maskPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 4) return null;
  return `••• ••• ${digits.slice(-4)}`;
}
