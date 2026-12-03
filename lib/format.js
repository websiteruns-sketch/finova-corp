// Currency + date formatting helpers (multi-currency, locale aware).
//
// The active locale is module-level rather than passed through every call
// site: there is only ever one signed-in member per browser, and the store
// sets it from their profile as soon as it loads. Components re-render on
// that same state update, so the switch is picked up everywhere at once.

import { t } from "./i18n";

let LOCALE = "en-US";

export function setLocale(locale) {
  LOCALE = locale || "en-US";
}

export function getLocale() {
  return LOCALE;
}

export function formatMoney(amount, currency = "USD", opts = {}) {
  const { hide = false, sign = false } = opts;
  if (hide) return "••••••";
  const value = Number(amount) || 0;
  const formatted = new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  if (sign) {
    const prefix = value < 0 ? "−" : "+";
    return `${prefix}${formatted}`;
  }
  return value < 0 ? `−${formatted}` : formatted;
}

export function currencySymbol(currency = "USD") {
  const map = { USD: "$", EUR: "€", GBP: "£", CAD: "C$", JPY: "¥", AUD: "A$" };
  return map[currency] || currency;
}

export function formatCompact(amount, currency = "USD") {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function maskNumber(number, visible = 4) {
  const str = String(number).replace(/\s/g, "");
  const tail = str.slice(-visible);
  return `•••• ${tail}`;
}

export function groupCard(number) {
  return String(number)
    .replace(/\s/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

export function relativeTime(iso) {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.round((now - then) / 1000);
  if (diff < 60) return t("time.justNow");
  if (diff < 3600) return t("time.minutesAgo", { n: Math.floor(diff / 60) });
  if (diff < 86400) return t("time.hoursAgo", { n: Math.floor(diff / 3600) });
  if (diff < 172800) return t("time.yesterday");
  return new Date(iso).toLocaleDateString(LOCALE, { month: "short", day: "numeric" });
}

// Full date — used on detail screens and receipts.
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString(LOCALE, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Compact date for list rows: "5 Aug 2026" (and without the year when it's
// the current one, which is the common case).
export function formatShortDate(iso) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Date and time together, for rows that aren't grouped under a day heading.
export function formatDateTime(iso) {
  return `${formatShortDate(iso)}, ${formatTime(iso)}`;
}

// Value for a <input type="datetime-local">, which expects local wall-clock
// time with no zone suffix. Pair with `new Date(value).toISOString()` to send.
export function toDateTimeLocal(iso = Date.now()) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return t("time.today");
  if (d.toDateString() === yest.toDateString()) return t("time.yesterday");
  return d.toLocaleDateString(LOCALE, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}
