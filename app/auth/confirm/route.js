import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["signup", "magiclink", "email"]);

// The link in the verification email lands here. verifyOtp() confirms the
// email address and returns a session, which the server client writes into
// cookies — so the member arrives in the app already signed in.
export async function GET(req) {
  const url = new URL(req.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");

  if (!tokenHash || !ALLOWED_TYPES.has(type)) redirect("/login?verify=invalid");

  const supabase = getServerSupabase();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });

  // Expired or already-used links end up here; the login page offers a resend.
  if (error) redirect("/login?verify=expired");

  redirect("/dashboard?verified=1");
}
