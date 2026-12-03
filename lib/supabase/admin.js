import { createClient } from "@supabase/supabase-js";
import ws from "ws";

// Node < 22 has no global WebSocket, which supabase-js's realtime client needs
// at construction time. Polyfill it (server runtime only).
if (typeof globalThis.WebSocket === "undefined") globalThis.WebSocket = ws;

// Service-role client — SERVER ONLY. Bypasses Row Level Security, so it must
// never be imported into client components. Used by admin route handlers after
// verifying the caller is an allow-listed admin.
export function getAdminSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
