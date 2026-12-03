// Email verification helpers — SERVER ONLY (uses the service-role client).
//
// Flow: the user is created unconfirmed, Supabase hands us a one-time hashed
// token, and we email a link to our own /auth/confirm route. That route trades
// the token for a session (verifyOtp), which also marks the email confirmed.
// Building the link ourselves (rather than Supabase's action_link) keeps the
// whole round trip on our domain and lets the session cookie be set server-side.

import { emailVerifyAddress, siteUrl } from "./email";

export function confirmLink(hashedToken, type) {
  const url = new URL("/auth/confirm", siteUrl());
  url.searchParams.set("token_hash", hashedToken);
  url.searchParams.set("type", type);
  return url.toString();
}

// Email a fresh verification link to an existing, still-unconfirmed user.
// A magic link confirms the address when it's used, so it doubles as a
// "resend verification" for accounts created by signup.
export async function sendVerificationForExistingUser(admin, { email, name }) {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data?.properties?.hashed_token) return { ok: false, error: error?.message || "Could not create link" };
  return emailVerifyAddress({ to: email, name, link: confirmLink(data.properties.hashed_token, "magiclink") });
}

// Look a user up by email via their profile row (auth has no email filter).
export async function findUserByEmail(admin, email) {
  const { data: prof } = await admin
    .from("profiles")
    .select("id, name")
    .eq("email", String(email).trim().toLowerCase()) // auth stores emails lowercased
    .maybeSingle();
  if (!prof) return null;
  const { data } = await admin.auth.admin.getUserById(prof.id);
  return data?.user ? { user: data.user, name: prof.name } : null;
}
