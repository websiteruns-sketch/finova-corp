import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import ws from "ws";

// Polyfill WebSocket for Node < 22 (supabase-js constructs a realtime client).
if (typeof globalThis.WebSocket === "undefined") globalThis.WebSocket = ws;

// Supabase client bound to the request cookies — use in Server Components,
// Route Handlers, and Server Actions. Respects RLS as the signed-in user.
export function getServerSupabase() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
        set(name, value, options) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch (e) {
            /* called from a Server Component — safe to ignore */
          }
        },
        remove(name, options) {
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch (e) {
            /* ignore */
          }
        },
      },
    }
  );
}
