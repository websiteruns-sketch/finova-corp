// Admin access is controlled by an email allowlist.
// - BUILTIN_ADMIN_EMAILS is hard-coded so the primary admin always has access,
//   even if the env vars are forgotten in a new deployment.
// - ADMIN_EMAILS is server-only (authoritative check in route handlers).
// - NEXT_PUBLIC_ADMIN_EMAILS is exposed to the client, only to decide whether
//   to show the admin console UI. Real authorization always happens server-side.

// Baked-in admins. Add more addresses here if you want them to always have
// access regardless of env configuration.
export const BUILTIN_ADMIN_EMAILS = [
  "admin@finovacorp.com",
];

function parse(list) {
  return (list || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function builtin() {
  return BUILTIN_ADMIN_EMAILS.map((e) => e.toLowerCase());
}

// Server-side authoritative check.
export function isAdminEmail(email) {
  if (!email) return false;
  const list = [
    ...builtin(),
    ...parse(process.env.ADMIN_EMAILS || process.env.NEXT_PUBLIC_ADMIN_EMAILS),
  ];
  return list.includes(String(email).toLowerCase());
}

// Client-side (UI gating only).
export function isAdminEmailClient(email) {
  if (!email) return false;
  const list = [
    ...builtin(),
    ...parse(process.env.NEXT_PUBLIC_ADMIN_EMAILS),
  ];
  return list.includes(String(email).toLowerCase());
}
