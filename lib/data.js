// Seed data for North Wind — realistic multi-currency demo state.

export const USER = {
  name: "Immogdata",
  firstName: "Immogdata",
  handle: "@immogdata",
  email: "immogdata@finovacorp.com",
  phone: "+1 (312) 555-0199",
  address: "1400 N Lake Shore Dr, Chicago, IL 60610",
  dob: "12 Apr 1990",
  avatar: null, // falls back to initials
  memberSince: "2021",
  tier: "Private Client",
};

export const BRAND = {
  name: "North Wind",
  short: "North Wind",
  tagline: "Building Strength Together",
  swift: "FNOVKY33",
  routing: "251480576",
  bankAddress: "The Harbour Center, 42 North Church Street, George Town, Cayman Islands",
  supportEmail: "support@finovacorp.online",
  phone: "+1 (345) 949-8200",
  hours: "Mon–Thu 8:30am–5:00pm · Fri 8:30am–6:00pm · Sat 9:00am–1:00pm",
};

// Multi-currency accounts — swipeable on the dashboard.
export const seedAccounts = [
  {
    id: "acc_usd",
    label: "USD Everyday",
    type: "Checking",
    currency: "USD",
    number: "4021 8890 0979 3312",
    routing: "071000013",
    iban: null,
    balance: 442971.0,
    available: 442971.0,
    gradient: "from-brand-600 to-brand-800",
    primary: true,
  },
  {
    id: "acc_eur",
    label: "EUR Wallet",
    type: "Multi-currency",
    currency: "EUR",
    number: "6733 1120 4408 7761",
    routing: null,
    iban: "DE89 3704 0044 0532 0130 00",
    balance: 128540.55,
    available: 128540.55,
    gradient: "from-[#2563eb] to-[#1e3a8a]",
    primary: false,
  },
  {
    id: "acc_gbp",
    label: "GBP Wallet",
    type: "Multi-currency",
    currency: "GBP",
    number: "5590 7741 2093 8845",
    routing: null,
    iban: "GB29 NWBK 6016 1331 9268 19",
    sortCode: "60-16-13",
    balance: 96230.18,
    available: 96230.18,
    gradient: "from-[#0e7490] to-[#164e63]",
    primary: false,
  },
  {
    id: "acc_cad",
    label: "CAD Savings",
    type: "Savings",
    currency: "CAD",
    number: "3388 0021 7745 1190",
    routing: "021000021",
    iban: null,
    balance: 58120.4,
    available: 58120.4,
    gradient: "from-[#c2410c] to-[#7c2d12]",
    primary: false,
    apy: "3.85%",
  },
];

// Recent transactions across accounts.
const now = new Date();
function daysAgo(d, h = 10, m = 0) {
  const t = new Date(now);
  t.setDate(t.getDate() - d);
  t.setHours(h, m, 0, 0);
  return t.toISOString();
}

export const seedTransactions = [
  { id: "t1", accountId: "acc_usd", dir: "credit", title: "Payroll — Northwind Corp", category: "Income", method: "ACH Credit", amount: 8450.0, currency: "USD", status: "completed", date: daysAgo(0, 8, 12) },
  { id: "t2", accountId: "acc_usd", dir: "debit", title: "Apple Store", category: "Shopping", method: "Card", amount: 1299.0, currency: "USD", status: "completed", date: daysAgo(0, 12, 30) },
  { id: "t3", accountId: "acc_usd", dir: "debit", title: "Whole Foods Market", category: "Groceries", method: "Card", amount: 214.62, currency: "USD", status: "completed", date: daysAgo(0, 18, 5) },
  { id: "t4", accountId: "acc_eur", dir: "credit", title: "Invoice #2291 — Lumen GmbH", category: "Business", method: "SEPA Credit", amount: 12500.0, currency: "EUR", status: "completed", date: daysAgo(1, 9, 40) },
  { id: "t5", accountId: "acc_usd", dir: "debit", title: "Delta Air Lines", category: "Travel", method: "Card", amount: 843.2, currency: "USD", status: "completed", date: daysAgo(1, 14, 15) },
  { id: "t6", accountId: "acc_gbp", dir: "debit", title: "Selfridges London", category: "Shopping", method: "Card", amount: 620.0, currency: "GBP", status: "completed", date: daysAgo(2, 11, 0) },
  { id: "t7", accountId: "acc_usd", dir: "debit", title: "Transfer to Marcus Webb", category: "Transfer", method: "Wire", amount: 5000.0, currency: "USD", status: "completed", date: daysAgo(2, 16, 22) },
  { id: "t8", accountId: "acc_usd", dir: "credit", title: "Refund — Amazon", category: "Refund", method: "Card", amount: 89.99, currency: "USD", status: "completed", date: daysAgo(3, 10, 0) },
  { id: "t9", accountId: "acc_cad", dir: "credit", title: "Interest earned", category: "Interest", method: "Internal", amount: 182.4, currency: "CAD", status: "completed", date: daysAgo(3, 0, 5) },
  { id: "t10", accountId: "acc_usd", dir: "debit", title: "Con Edison — Utilities", category: "Bills", method: "ACH Debit", amount: 312.44, currency: "USD", status: "completed", date: daysAgo(4, 9, 0) },
  { id: "t11", accountId: "acc_eur", dir: "debit", title: "Hotel Adlon Berlin", category: "Travel", method: "Card", amount: 940.0, currency: "EUR", status: "completed", date: daysAgo(5, 13, 30) },
  { id: "t12", accountId: "acc_usd", dir: "debit", title: "Spotify Premium", category: "Subscriptions", method: "Card", amount: 16.99, currency: "USD", status: "completed", date: daysAgo(6, 7, 45) },
  { id: "t13", accountId: "acc_usd", dir: "credit", title: "Stripe payout", category: "Income", method: "ACH Credit", amount: 3120.5, currency: "USD", status: "completed", date: daysAgo(7, 6, 0) },
  { id: "t14", accountId: "acc_gbp", dir: "credit", title: "Client retainer — Halcyon Ltd", category: "Business", method: "Faster Payments", amount: 4500.0, currency: "GBP", status: "completed", date: daysAgo(8, 10, 10) },
];

export const seedCards = [
  {
    id: "card_1",
    accountId: "acc_usd",
    label: "Everyday Virtual",
    network: "visa",
    number: "4147 2093 5567 1024",
    exp: "08/28",
    cvv: "412",
    holder: "IMMOGDATA",
    frozen: false,
    gradient: "from-brand-600 to-brand-900",
    currency: "USD",
    limit: 15000,
    spent: 4291.5,
  },
  {
    id: "card_2",
    accountId: "acc_usd",
    label: "Online Shopping",
    network: "mastercard",
    number: "5312 7788 4410 9963",
    exp: "03/27",
    cvv: "889",
    holder: "IMMOGDATA",
    frozen: false,
    gradient: "from-[#334155] to-[#0f172a]",
    currency: "USD",
    limit: 5000,
    spent: 1299.0,
  },
  {
    id: "card_3",
    accountId: "acc_eur",
    label: "EUR Travel",
    network: "visa",
    number: "4539 6612 0087 4432",
    exp: "11/27",
    cvv: "233",
    holder: "IMMOGDATA",
    frozen: true,
    gradient: "from-[#2563eb] to-[#1e3a8a]",
    currency: "EUR",
    limit: 10000,
    spent: 1880.0,
  },
];

export const seedPayees = [
  { id: "p1", name: "Marcus Webb", bank: "Chase Bank", accountNumber: "•••• 4471", initials: "MW", color: "bg-rose-500" },
  { id: "p2", name: "Sarah Okafor", bank: "Bank of America", accountNumber: "•••• 8820", initials: "SO", color: "bg-emerald-500" },
  { id: "p3", name: "Lumen GmbH", bank: "Deutsche Bank", accountNumber: "IBAN •••• 1300", initials: "LG", color: "bg-indigo-500" },
  { id: "p4", name: "Halcyon Ltd", bank: "NatWest", accountNumber: "•••• 6819", initials: "HL", color: "bg-amber-500" },
  { id: "p5", name: "Daniel Kim", bank: "Wells Fargo", accountNumber: "•••• 2093", initials: "DK", color: "bg-sky-500" },
];

export const seedNotifications = [
  { id: "n1", type: "credit", title: "Money received", body: "Payroll — Northwind Corp deposited $8,450.00", date: daysAgo(0, 8, 12), read: false },
  { id: "n2", type: "security", title: "New device signed in", body: "iPhone 15 Pro • Chicago, IL", date: daysAgo(0, 7, 30), read: false },
  { id: "n3", type: "card", title: "Card payment", body: "Apple Store — $1,299.00 on Everyday Virtual", date: daysAgo(0, 12, 30), read: true },
  { id: "n4", type: "info", title: "Statement ready", body: "Your June statement is available to download.", date: daysAgo(2, 9, 0), read: true },
];

export const seedMessages = [
  {
    id: "msg1",
    from: "admin",
    author: "North Wind Support",
    text: "Welcome to North Wind, Immogdata. Your Private Client account is fully active. You can reach our team right here anytime — we're happy to help.",
    date: daysAgo(1, 9, 15),
    read: true,
  },
];
