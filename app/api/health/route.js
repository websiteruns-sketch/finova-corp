import { NextResponse } from "next/server";
import { emailConfigured, notifyAddresses } from "@/lib/email";
import { telegramConfigured } from "@/lib/telegram";
import { EMAIL_ALERTS_ENABLED } from "@/lib/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Deployment diagnostics. Reports *whether* things are configured, never what
// they are — no keys, no tokens, and email addresses only as a count.
//
// Its real value is answering "is the code I just pushed actually live, and did
// the environment variables reach it?" without redeploying blind. A missing
// route means the deployment predates this file; `false` against a channel
// means its variables never made it into the build.
export async function GET() {
  return NextResponse.json({
    ok: true,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local",
    branch: process.env.VERCEL_GIT_COMMIT_REF || null,
    deployedAt: process.env.VERCEL_DEPLOYMENT_ID ? undefined : "local",
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    alerts: {
      email: emailConfigured(),
      emailRecipients: notifyAddresses().length,
      telegram: telegramConfigured(),
      // Alerts to support by email — off by default, Telegram covers them.
      supportEmailAlerts: EMAIL_ALERTS_ENABLED,
    },
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || null,
  });
}
