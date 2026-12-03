// Telegram alerts for support — SERVER ONLY.
//
// Unlike email this has no domain or deliverability setup: create a bot with
// @BotFather, send it one message so it's allowed to reply, and alerts arrive
// as push notifications on any phone.
//
// A no-op when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is unset, so the app runs
// unchanged without it — same contract as the email layer.

const API = "https://api.telegram.org";

export function telegramConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

// Telegram's HTML mode only allows a few tags; everything else must be escaped
// or the whole message is rejected with a parse error.
const escape = (s) =>
  String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// Tolerates NEXT_PUBLIC_SITE_URL without a scheme — Telegram rejects the
// whole message if a link isn't a full https:// URL.
const siteUrl = () => {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3211")
  ).trim();
  return (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, "");
};

// Chat ids can be a comma-separated list, so several people can be on call.
function chatIds() {
  return String(process.env.TELEGRAM_CHAT_ID || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function send(html) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const ids = chatIds();
  if (!token || ids.length === 0) return { skipped: true };

  const results = await Promise.allSettled(
    ids.map(async (chat_id) => {
      const res = await fetch(`${API}/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id,
          text: html,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        // 403 here almost always means the chat hasn't messaged the bot yet.
        console.error("[telegram] send failed", res.status, body.slice(0, 300));
        throw new Error(`Telegram ${res.status}`);
      }
      return true;
    })
  );
  const ok = results.filter((r) => r.status === "fulfilled").length;
  return { ok: ok > 0, sent: ok, of: ids.length };
}

const preview = (text, attachments = []) => {
  const t = String(text || "").trim();
  if (t) return t.length > 400 ? t.slice(0, 400) + "…" : t;
  return attachments.length ? `(${attachments.length} attachment(s))` : "(no text)";
};

// Someone wrote in — ping support's phone.
export function telegramAdminNewMessage({ fromName, fromKind, text, attachments, threadHint }) {
  const who = fromKind === "guest" ? "Visitor" : "Member";
  const lines = [
    `💬 <b>New ${who.toLowerCase()} message</b>`,
    `<b>${escape(fromName || who)}</b>${threadHint ? ` · ${escape(threadHint)}` : ""}`,
    "",
    escape(preview(text, attachments)),
    "",
    `<a href="${escape(siteUrl())}/admin/inbox">Open the inbox</a>`,
  ];
  return send(lines.join("\n"));
}

// A new account application is ready for review.
export function telegramNewApplication({ name, email, accountType, userId }) {
  const base = siteUrl();
  const lines = [
    `🪪 <b>New account application</b>`,
    `<b>${escape(name || email)}</b> · ${escape(accountType === "corporate" ? "Corporate" : "Personal")}`,
    escape(email || ""),
    "",
    `<a href="${escape(base)}/admin/${escape(userId)}">Review the application</a>`,
  ];
  return send(lines.join("\n"));
}
