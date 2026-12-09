// Transactional email via Resend's REST API (no SDK — one fetch call).
//
// SERVER ONLY. Never import this into a client component; it reads the API key.
//
// Every function here is a no-op when RESEND_API_KEY is unset, so the app runs
// perfectly well without email configured — messages still arrive in-app, they
// just don't get an email nudge. That keeps local development quiet and means a
// missing key can never break a member's message from sending.

import { BRAND } from "./data";

const API = "https://api.resend.com/emails";

// Resend's shared sender works with no domain setup, but only delivers to the
// address that owns the Resend account. Set EMAIL_FROM to something on your own
// verified domain to reach anyone else.
const FROM = process.env.EMAIL_FROM || "North Wind <onboarding@resend.dev>";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

// Admins who should hear about incoming support messages.
export function notifyAddresses() {
  const raw = process.env.NOTIFY_EMAILS || process.env.ADMIN_EMAILS || "";
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

// Public base URL for links in emails. Tolerates a value entered without a
// scheme ("www.example.com") or with a trailing slash — both are easy to type
// into a dashboard and would otherwise produce broken links.
const siteUrl = () => {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3211")
  ).trim();
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withScheme.replace(/\/+$/, "");
};

const escape = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

// The email template — "private bank" styling: ivory canvas, deep green
// letterhead with the white logo and a gold rule, Georgia serif headings that
// echo the NORTH WIND wordmark, and a signed-off closing.
//
// Table-based on purpose: Outlook renders HTML with the Word engine, which
// ignores max-width, flex and most of what works in a browser. Tables with
// inline styles are the only layout that survives every client, so this reads
// like 2005 markup and does so deliberately. The button has a VML fallback so
// Outlook draws it with rounded corners instead of a bare link.
//
// Also earning their keep: a hidden preheader (the grey preview text next to
// the subject), alt text carrying the bank's name for clients that block
// images, and a dark-mode block for clients that honour it.
const C = {
  canvas: "#f3efe6",
  card: "#ffffff",
  line: "#e8e2d4",
  ink: "#16181d",
  body: "#4a4e57",
  muted: "#8a8678",
  green: "#4a1014",
  greenBtn: "#9c1c24",
  gold: "#c99a1c",
  goldText: "#8a6a10",
  ivory: "#faf7f0",
};
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',Times,serif";

function template({ eyebrow, heading, intro, quote, rows = [], action, footer, preheader }) {
  const preview = preheader || intro || heading;
  const site = siteUrl();

  const rowsHtml = rows.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border-top:1px solid ${C.line}" class="rule">
        ${rows
          .map(
            ([label, value]) => `<tr>
            <td class="muted" style="padding:13px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:13px;line-height:19px;color:${C.muted}">${escape(label)}</td>
            <td class="txt rule" align="right" style="padding:13px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:14px;line-height:19px;color:${C.ink};font-weight:600">${escape(value)}</td>
          </tr>`
          )
          .join("")}
      </table>`
    : "";

  const button = action
    ? `<!--[if mso]>
       <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escape(action.href)}"
         style="height:50px;v-text-anchor:middle;width:260px;" arcsize="16%" stroke="f" fillcolor="${C.greenBtn}">
         <w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${escape(action.label)}</center>
       </v:roundrect>
       <![endif]-->
       <!--[if !mso]><!-- -->
       <a href="${escape(action.href)}" class="btn"
          style="display:inline-block;background:${C.greenBtn};color:#ffffff;font-family:${SANS};font-size:15px;font-weight:600;line-height:20px;letter-spacing:.01em;text-decoration:none;padding:15px 30px;border-radius:8px;mso-hide:all">${escape(action.label)}&nbsp;&nbsp;&rarr;</a>
       <!--<![endif]-->`
    : "";

  return `<!doctype html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escape(heading)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  @media (max-width:600px){
    .sm-px{padding-left:24px!important;padding-right:24px!important}
    .sm-full{width:100%!important}
    .sm-h1{font-size:24px!important;line-height:31px!important}
  }
  @media (prefers-color-scheme:dark){
    .body-bg{background:#0e0f12!important}
    .card{background:#17191e!important;border-color:#2a2c33!important}
    .txt{color:#f1eee6!important}
    .muted{color:#a9a597!important}
    .rule{border-color:#2a2c33!important}
    .quote{background:#1f2128!important}
    .ivory{background:#1b1d22!important}
  }
</style>
</head>
<body class="body-bg" style="margin:0;padding:0;width:100%;background:${C.canvas};-webkit-font-smoothing:antialiased">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;height:0;width:0">${escape(preview)}</div>
  <div style="display:none;max-height:0;overflow:hidden">&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${C.canvas}" class="body-bg">
    <tr><td align="center" style="padding:40px 12px 28px">

      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" class="sm-full card"
             style="width:600px;max-width:600px;background:${C.card};border:1px solid ${C.line};border-radius:14px;overflow:hidden">

        <!-- Letterhead -->
        <tr><td class="sm-px" style="padding:30px 40px 26px;background:${C.green}" bgcolor="${C.green}">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
            <td valign="middle">
              <a href="${escape(site)}" style="text-decoration:none;color:#ffffff;font-family:${SERIF};font-size:22px;font-weight:700;letter-spacing:.04em">
                ${escape(BRAND.name)}
              </a>
            </td>
            <td valign="middle" align="right" style="font-family:${SANS};font-size:10px;line-height:14px;letter-spacing:.22em;text-transform:uppercase;color:#d8c48a">
              Private&nbsp;Client<br>Services
            </td>
          </tr></table>
        </td></tr>
        <tr><td style="height:3px;background:${C.gold};font-size:0;line-height:0" bgcolor="${C.gold}">&nbsp;</td></tr>

        <!-- Heading -->
        <tr><td class="sm-px" style="padding:40px 40px 8px">
          ${
            eyebrow
              ? `<p style="margin:0 0 14px;font-family:${SANS};font-size:11px;line-height:14px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:${C.goldText}">${escape(eyebrow)}</p>`
              : ""
          }
          <h1 class="txt sm-h1" style="margin:0 0 16px;font-family:${SERIF};font-size:28px;line-height:36px;font-weight:400;letter-spacing:-.01em;color:${C.ink}">${escape(heading)}</h1>
          <p class="muted" style="margin:0 0 28px;font-family:${SANS};font-size:15px;line-height:25px;color:${C.body}">${escape(intro)}</p>
        </td></tr>

        ${
          quote
            ? `<tr><td class="sm-px" style="padding:0 40px 28px">
                 <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:separate">
                   <tr>
                     <td width="3" style="background:${C.gold};font-size:0;line-height:0;border-radius:3px 0 0 3px" bgcolor="${C.gold}">&nbsp;</td>
                     <td class="quote txt" style="padding:18px 20px;background:${C.ivory};border-radius:0 8px 8px 0;font-family:${SERIF};font-size:16px;line-height:26px;font-style:italic;color:${C.ink}">&ldquo;${escape(quote)}&rdquo;</td>
                   </tr>
                 </table>
               </td></tr>`
            : ""
        }

        ${rowsHtml ? `<tr><td class="sm-px" style="padding:0 40px 28px">${rowsHtml}</td></tr>` : ""}

        ${
          action
            ? `<tr><td class="sm-px" style="padding:4px 40px 12px">${button}</td></tr>
               <tr><td class="sm-px" style="padding:10px 40px 32px">
                 <p class="muted" style="margin:0;font-family:${SANS};font-size:12px;line-height:18px;color:${C.muted};word-break:break-all">
                   Button not working? Paste this link into your browser:<br>
                   <a href="${escape(action.href)}" style="color:${C.greenBtn};text-decoration:underline">${escape(action.href)}</a>
                 </p>
               </td></tr>`
            : `<tr><td style="height:8px;font-size:0;line-height:0">&nbsp;</td></tr>`
        }

        <!-- Sign-off -->
        <tr><td class="sm-px" style="padding:0 40px 32px">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-top:1px solid ${C.line}" class="rule"><tr>
            <td style="padding-top:22px">
              <p class="txt" style="margin:0;font-family:${SERIF};font-size:16px;line-height:22px;color:${C.ink}">The ${escape(BRAND.name)} team</p>
              <p class="muted" style="margin:2px 0 0;font-family:${SANS};font-size:12px;line-height:18px;color:${C.muted}">Private Client Services · available 24/7 in your app</p>
            </td>
          </tr></table>
        </td></tr>

        <!-- Security note -->
        <tr><td class="sm-px ivory" style="padding:16px 40px;background:${C.ivory};border-top:1px solid ${C.line}" bgcolor="${C.ivory}">
          <p class="muted" style="margin:0;font-family:${SANS};font-size:12px;line-height:18px;color:${C.muted}">
            <span style="color:${C.goldText};font-weight:600">&#128274;&nbsp;Security</span>&nbsp;·&nbsp;${escape(BRAND.name)} will never ask for your PIN, password or a one-time code by email, text or phone.
          </p>
        </td></tr>
      </table>

      <!-- Footer -->
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" class="sm-full" style="width:600px;max-width:600px">
        <tr><td class="sm-px" style="padding:24px 40px 0;text-align:center">
          <p style="margin:0 0 10px;font-family:${SANS};font-size:12px;line-height:18px">
            <a href="${escape(site)}" style="color:${C.greenBtn};text-decoration:none;font-weight:600">Website</a>
            <span class="muted" style="color:${C.muted}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>
            <a href="${escape(site)}/messages" style="color:${C.greenBtn};text-decoration:none;font-weight:600">Contact support</a>
            <span class="muted" style="color:${C.muted}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>
            <a href="${escape(site)}/#security" style="color:${C.greenBtn};text-decoration:none;font-weight:600">Security centre</a>
          </p>
          <p class="muted" style="margin:0 0 6px;font-family:${SANS};font-size:11px;line-height:17px;color:${C.muted}">${escape(
            footer || `${BRAND.name} · this is an automated notification`
          )}</p>
          <p class="muted" style="margin:0;font-family:${SANS};font-size:11px;line-height:17px;color:${C.muted}">
            ${escape(BRAND.name)} · ${escape(BRAND.bankAddress)}<br>
            SWIFT ${escape(BRAND.swift)} · Member FDIC · Equal Housing Lender
          </p>
        </td></tr>
      </table>

    </td></tr>
  </table>
</body></html>`;
}

async function send({ to, subject, eyebrow, heading, intro, quote, rows, action, footer, preheader }) {
  const key = process.env.RESEND_API_KEY;
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!key || recipients.length === 0) return { skipped: true };

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: recipients,
        ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
        subject,
        html: template({ eyebrow, heading, intro, quote, rows, action, footer, preheader }),
        text: `${heading}\n\n${intro}${quote ? `\n\n"${quote}"` : ""}${
          action ? `\n\n${action.label}: ${action.href}` : ""
        }`,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("[email] send failed", res.status, body.slice(0, 300));
      return { ok: false, error: `Resend ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    // Never let a mail failure break the request that triggered it.
    console.error("[email] send threw", e?.message);
    return { ok: false, error: e?.message };
  }
}

const preview = (text, attachments = []) => {
  const t = String(text || "").trim();
  if (t) return t.length > 300 ? t.slice(0, 300) + "…" : t;
  return attachments.length ? `Sent ${attachments.length} attachment(s)` : "(no text)";
};

/* ---------- the three notifications ---------- */

// Someone wrote in — tell support.
export function emailAdminNewMessage({ fromName, fromKind, text, attachments, threadHint }) {
  const who = fromKind === "guest" ? "a website visitor" : "a member";
  return send({
    to: notifyAddresses(),
    subject: `New message from ${fromName || who}`,
    eyebrow: "Support inbox",
    heading: `New message from ${fromName || "someone"}`,
    intro: `You have a new support message from ${who}${threadHint ? ` (${threadHint})` : ""}.`,
    quote: preview(text, attachments),
    action: { label: "Open the inbox", href: `${siteUrl()}/admin/inbox` },
    footer: "You're getting this because your address is on the admin list.",
  });
}

// Support replied — tell the member.
export function emailMemberReply({ to, name, text, attachments }) {
  return send({
    to,
    subject: `${BRAND.short} Support replied to you`,
    eyebrow: "Message",
    heading: `Hi ${String(name || "there").split(" ")[0]}, support has replied`,
    intro: "You have a new message waiting in your account.",
    quote: preview(text, attachments),
    action: { label: "Read the message", href: `${siteUrl()}/messages` },
  });
}

// Anything that lands in the member's in-app notification bell — money in or
// out, a transfer decision, a card, a suspension, or a note support typed by
// hand. Deliberately one function: the admin API funnels every notification
// through a single helper, so wiring it here covers all of them at once.
const NOTIFICATION_LINKS = {
  credit: "/history",
  debit: "/history",
  card: "/cards",
  message: "/messages",
  security: "/dashboard",
  info: "/dashboard",
};

const NOTIFICATION_EYEBROWS = {
  credit: "Money in",
  debit: "Money out",
  card: "Cards",
  message: "Message",
  security: "Security",
  info: "Account update",
};

export function emailMemberNotification({ to, name, title, body, type = "info" }) {
  return send({
    to,
    subject: title,
    eyebrow: NOTIFICATION_EYEBROWS[type] || "Account update",
    heading: title,
    intro: body || `Hi ${String(name || "there").split(" ")[0]}, there's an update on your account.`,
    action: {
      label: "Open your account",
      href: `${siteUrl()}${NOTIFICATION_LINKS[type] || "/dashboard"}`,
    },
    footer: `${BRAND.name} · sent because this affects your account`,
  });
}

// Confirm a new member's email address. Unlike the notifications above, the
// caller needs to know whether this was actually sent — without it the member
// can't sign in — so the result is returned rather than swallowed.
export function emailVerifyAddress({ to, name, link }) {
  return send({
    to,
    subject: `Verify your email for ${BRAND.name}`,
    preheader: "One click to confirm your email address and finish opening your account.",
    eyebrow: "Verify your email",
    heading: `Hi ${String(name || "there").split(" ")[0]}, confirm your email`,
    intro:
      "Thanks for applying. Confirm this is your email address to finish setting up your account. " +
      "The link works once and expires in an hour — you can request a new one from the sign-in page.",
    action: { label: "Verify my email", href: link },
    footer: "Didn't apply? You can ignore this email — no account is opened without verification.",
  });
}

export { siteUrl };

// Support replied to a visitor who left an email address.
export function emailGuestReply({ to, name, text, attachments }) {
  return send({
    to,
    subject: `${BRAND.short} Support replied to you`,
    eyebrow: "Message",
    heading: `Hi ${String(name || "there").split(" ")[0]}, we've replied`,
    intro: "Someone from our team has answered your question. Open the chat on our site to read it and carry on the conversation.",
    quote: preview(text, attachments),
    action: { label: "Continue the chat", href: siteUrl() },
  });
}
