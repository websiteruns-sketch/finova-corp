// Pure DB-row → app-object mappers, shared by the client store and the admin API.

export const FRAUD_REASON =
  "suspected fraudulent activity or an unrecognized login on your account";

export function mapAccount(a) {
  return {
    id: a.id,
    label: a.label,
    type: a.type,
    currency: a.currency,
    number: a.number,
    routing: a.routing,
    iban: a.iban,
    sortCode: a.sort_code,
    balance: Number(a.balance),
    available: Number(a.available),
    gradient: a.gradient || "from-brand-600 to-brand-800",
    apy: a.apy,
    primary: a.is_primary,
  };
}

export function mapCard(c) {
  return {
    id: c.id,
    accountId: c.account_id,
    label: c.label,
    network: c.network,
    number: c.number,
    exp: c.exp,
    cvv: c.cvv,
    holder: c.holder,
    frozen: c.frozen,
    gradient: c.gradient || "from-brand-600 to-brand-900",
    currency: c.currency,
    limit: Number(c.limit_amount),
    spent: Number(c.spent),
  };
}

export function mapTx(t) {
  return {
    id: t.id,
    accountId: t.account_id,
    cardId: t.card_id,
    dir: t.dir,
    title: t.title,
    category: t.category,
    method: t.method,
    amount: Number(t.amount),
    currency: t.currency,
    status: t.status,
    date: t.created_at,
    memo: t.memo,
    payee: t.payee,
  };
}

export function mapMsg(m) {
  return {
    id: m.id,
    from: m.sender,
    author: m.author,
    text: m.body,
    attachments: m.attachments || [],
    read: m.read,
    date: m.created_at,
  };
}

export function mapNotif(n) {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    read: n.read,
    date: n.created_at,
  };
}

export function mapActivity(a) {
  return {
    id: a.id,
    kind: a.kind,
    title: a.title,
    detail: a.detail,
    amount: a.amount == null ? null : Number(a.amount),
    currency: a.currency,
    method: a.method,
    status: a.status,
    meta: a.meta || {},
    date: a.created_at,
  };
}

export function mapUser(p, accounts, cards, transactions, messages, notifications, activity) {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    avatar: p.avatar_url || null,
    tier: p.tier || "Personal",
    status: p.status,
    suspendReason: p.suspend_reason,
    txSuspended: p.tx_suspended,
    txSuspendReason: p.tx_suspend_reason,
    createdAt: p.created_at,
    // Before migration 006 these columns don't exist; treat everyone as done.
    applicationStage: p.application_stage || "complete",
    applicationNote: p.application_note || null,
    onboarded: p.onboarded !== false,
    prefs: {
      hideBalance: p.hide_balance,
      activeAccountId: p.active_account_id,
      pin: p.pin || "1990",
      locale: p.locale || "en-US",
    },
    accounts: (accounts || []).map(mapAccount),
    cards: (cards || []).map(mapCard),
    transactions: (transactions || []).map(mapTx),
    messages: (messages || []).map(mapMsg),
    notifications: (notifications || []).map(mapNotif),
    activity: (activity || []).map(mapActivity),
  };
}

// Currency-aware account fields for newly created accounts.
const CURRENCY_GRADIENTS = {
  USD: "from-brand-600 to-brand-800",
  EUR: "from-[#2563eb] to-[#1e3a8a]",
  GBP: "from-[#0e7490] to-[#164e63]",
  CAD: "from-[#c2410c] to-[#7c2d12]",
  AUD: "from-[#4f46e5] to-[#312e81]",
  JPY: "from-[#be123c] to-[#881337]",
  CHF: "from-[#dc2626] to-[#991b1b]",
  BRL: "from-[#15803d] to-[#14532d]",
  CNY: "from-[#dc2626] to-[#7f1d1d]",
  SEK: "from-[#2563eb] to-[#1e3a8a]",
  NOK: "from-[#1d4ed8] to-[#172554]",
  DKK: "from-[#b91c1c] to-[#7f1d1d]",
  SGD: "from-[#e11d48] to-[#881337]",
  HKD: "from-[#dc2626] to-[#7f1d1d]",
  MXN: "from-[#16a34a] to-[#14532d]",
  INR: "from-[#f97316] to-[#9a3412]",
  ZAR: "from-[#059669] to-[#065f46]",
  NGN: "from-[#166534] to-[#052e16]",
  AED: "from-[#166534] to-[#052e16]",
  TRY: "from-[#dc2626] to-[#7f1d1d]",
  PLN: "from-[#b91c1c] to-[#7f1d1d]",
  NZD: "from-[#1e40af] to-[#1e3a8a]",
  KRW: "from-[#1d4ed8] to-[#172554]",
};

// Currencies that bank by IBAN (Europe, Middle East, and a few others).
const IBAN_CURRENCIES = new Set([
  "EUR", "GBP", "CHF", "SEK", "NOK", "DKK", "PLN", "TRY", "AED",
]);

function randDigits(n) {
  let s = "";
  for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
  return s;
}
const group = (s) => String(s).replace(/(.{4})/g, "$1 ").trim();

export function buildAccountRow(userId, { label, currency, type, openingBalance }) {
  const cur = currency || "USD";
  const bal = Number(openingBalance) || 0;
  const row = {
    user_id: userId,
    label: (label || `${cur} Account`).trim(),
    type: type || "Checking",
    currency: cur,
    number: group(randDigits(16)),
    routing: cur === "USD" || cur === "CAD" ? randDigits(9) : null,
    iban: IBAN_CURRENCIES.has(cur) ? group(cur + randDigits(20)).toUpperCase() : null,
    sort_code: cur === "GBP" ? `${randDigits(2)}-${randDigits(2)}-${randDigits(2)}` : null,
    balance: bal,
    available: bal,
    gradient: CURRENCY_GRADIENTS[cur] || "from-slate-600 to-slate-800",
    is_primary: false,
  };
  return row;
}

export function newCardNumber() {
  return group("4" + randDigits(15));
}
export function newCvv() {
  return randDigits(3);
}
