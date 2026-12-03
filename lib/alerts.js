// One place to fan a support alert out to every channel that's configured.
// SERVER ONLY.
//
// Both channels are optional and independent: run email only, Telegram only,
// both, or neither. Failures are swallowed per channel — an alert never blocks
// or breaks the message that triggered it.

import { emailAdminNewMessage } from "./email";
import { telegramAdminNewMessage } from "./telegram";

// Whether incoming messages also email support. Off by default: Telegram
// already covers these, and doubling them up burns the mail quota that
// member-facing email — replies, transfers, suspensions — actually needs.
// Set ALERT_EMAIL=on to turn it back on.
//
// This only affects alerts TO support. Everything sent to members is
// unconditional.
export const EMAIL_ALERTS_ENABLED =
  String(process.env.ALERT_EMAIL ?? "off").trim().toLowerCase() === "on";

// When support alerts by email are on, they're debounced: a follow-up within
// this window of the sender's previous message doesn't send a second one.
//
// Telegram is never debounced. It's a glanceable feed, and support wants to see
// the actual back-and-forth as it happens, not a summary of it.
export const EMAIL_DEBOUNCE_MS =
  Math.max(0, Number(process.env.ALERT_DEBOUNCE_SECONDS ?? 300)) * 1000;

/**
 * @param info            what to say — see email.js / telegram.js
 * @param sincePrevMs     ms since this sender's previous message, or null if
 *                        this is the first one. Only email looks at it.
 */
export async function alertSupportNewMessage(info, { sincePrevMs = null } = {}) {
  const continuesBurst = sincePrevMs !== null && sincePrevMs < EMAIL_DEBOUNCE_MS;
  const sendEmail = EMAIL_ALERTS_ENABLED && !continuesBurst;

  const tasks = [telegramAdminNewMessage(info)];
  if (sendEmail) tasks.push(emailAdminNewMessage(info));

  const results = await Promise.allSettled(tasks);
  results.forEach((r) => {
    if (r.status === "rejected") console.error("[alerts] channel failed", r.reason?.message);
  });
  return { ok: true, telegram: true, email: sendEmail };
}
