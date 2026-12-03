// Realistic transaction generator for the admin console.
//
// Pure functions, no I/O: the admin dialog calls generateTransactions() to
// build an editable preview, and only the rows the admin keeps are posted
// (app/api/admin → "addTransactionsBulk"). Amounts are typical for each
// category unless the admin overrides the range.

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const between = (min, max) => min + Math.random() * (max - min);
const round2 = (n) => Math.round(n * 100) / 100;

// Debit (money out) categories. `card: true` = can be paid by card.
export const DEBIT_CATEGORIES = {
  Gas: {
    label: "Gas",
    range: [28, 95],
    card: true,
    merchants: ["Shell", "Chevron", "BP", "ExxonMobil", "Marathon", "Speedway", "Circle K", "Sunoco", "Costco Gas"],
    methods: ["Card"],
  },
  Food: {
    label: "Food & dining",
    range: [8, 120],
    card: true,
    merchants: [
      "Starbucks", "Chipotle", "McDonald's", "Panera Bread", "Olive Garden", "Shake Shack", "Sweetgreen",
      "Uber Eats", "DoorDash", "Domino's Pizza", "Cheesecake Factory", "Dunkin'", "Five Guys",
    ],
    methods: ["Card"],
  },
  Groceries: {
    label: "Groceries",
    range: [35, 260],
    card: true,
    merchants: ["Whole Foods Market", "Trader Joe's", "Kroger", "Costco", "Walmart Grocery", "Safeway", "Publix", "Aldi", "Target Grocery"],
    methods: ["Card"],
  },
  Charity: {
    label: "Charity",
    range: [20, 500],
    card: true,
    merchants: [
      "American Red Cross", "UNICEF USA", "St. Jude Children's Research Hospital", "Feeding America",
      "Doctors Without Borders", "Habitat for Humanity", "World Wildlife Fund", "Local Food Bank",
    ],
    methods: ["Online", "Card"],
    prefix: "Donation — ",
  },
  Shopping: {
    label: "Shopping",
    range: [15, 450],
    card: true,
    merchants: ["Amazon", "Target", "Best Buy", "Apple Store", "Nike", "Macy's", "IKEA", "Home Depot", "Sephora", "Zara"],
    methods: ["Card"],
  },
  Bills: {
    label: "Bills & utilities",
    range: [45, 380],
    card: false,
    merchants: ["Con Edison", "Comcast Xfinity", "Verizon Wireless", "AT&T", "State Farm Insurance", "Spectrum", "Water Utility", "PG&E"],
    methods: ["ACH Debit", "Direct Debit"],
  },
  Subscriptions: {
    label: "Subscriptions",
    range: [5, 30],
    card: true,
    merchants: ["Netflix", "Spotify Premium", "Apple iCloud+", "YouTube Premium", "Adobe Creative Cloud", "Disney+", "Amazon Prime", "Hulu"],
    methods: ["Card"],
  },
  Travel: {
    label: "Travel",
    range: [90, 1400],
    card: true,
    merchants: ["Delta Air Lines", "United Airlines", "American Airlines", "Marriott", "Hilton", "Airbnb", "Expedia", "Hertz"],
    methods: ["Card"],
  },
  Transport: {
    label: "Transport",
    range: [6, 60],
    card: true,
    merchants: ["Uber", "Lyft", "Metro Transit", "SpotHero Parking", "E-ZPass", "Amtrak"],
    methods: ["Card"],
  },
  Entertainment: {
    label: "Entertainment",
    range: [12, 180],
    card: true,
    merchants: ["AMC Theatres", "Ticketmaster", "Steam", "PlayStation Store", "Live Nation", "Topgolf"],
    methods: ["Card"],
  },
  Health: {
    label: "Health",
    range: [10, 240],
    card: true,
    merchants: ["CVS Pharmacy", "Walgreens", "Planet Fitness", "Quest Diagnostics", "LabCorp", "One Medical"],
    methods: ["Card"],
  },
};

// Credit (money in) categories.
const PEOPLE = ["Marcus Webb", "Sarah Okafor", "Daniel Kim", "Priya Patel", "James Carter", "Elena Rossi", "Michael Brooks", "Aisha Bello"];
const COMPANIES = ["Northwind Corp", "Lumen GmbH", "Halcyon Ltd", "Brightline Studio", "Atlas Logistics", "Cobalt Partners", "Meridian Health"];

export const CREDIT_CATEGORIES = {
  Income: {
    label: "Salary / payroll",
    range: [1800, 6500],
    titles: () => `Payroll — ${pick(COMPANIES)}`,
    methods: ["ACH Credit", "Direct Deposit"],
  },
  Transfer: {
    label: "Transfers in",
    range: [50, 2500],
    titles: () => `Transfer from ${pick(PEOPLE)}`,
    methods: ["Zelle", "Wire", "Instant"],
  },
  Business: {
    label: "Client payments",
    range: [400, 9000],
    titles: () => `Invoice #${Math.floor(1000 + Math.random() * 9000)} — ${pick(COMPANIES)}`,
    methods: ["ACH Credit", "Wire"],
  },
  Refund: {
    label: "Refunds",
    range: [9, 320],
    titles: () => `Refund — ${pick(["Amazon", "Target", "Best Buy", "Delta Air Lines", "Nike", "Apple Store"])}`,
    methods: ["Card refund"],
  },
  Interest: {
    label: "Interest",
    range: [3, 120],
    titles: () => "Interest earned",
    methods: ["Internal"],
  },
};

// "Mix" presets → share of rows that are credits.
export const MIX_PRESETS = [
  { id: "debit", label: "Mostly debits", credit: 0.2 },
  { id: "balanced", label: "Balanced", credit: 0.5 },
  { id: "credit", label: "Mostly credits", credit: 0.8 },
];

// A random moment in [from, to], between 7am and 10pm local time.
function randomDate(from, to) {
  if (new Date(from) > new Date(to)) [from, to] = [to, from];
  const start = new Date(from);
  start.setHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setHours(23, 59, 59, 999);
  const now = Date.now();
  const hi = Math.min(end.getTime(), now); // never in the future
  const lo = Math.min(start.getTime(), hi);
  const d = new Date(between(lo, hi));
  d.setHours(7 + Math.floor(Math.random() * 15), Math.floor(Math.random() * 60), Math.floor(Math.random() * 60), 0);
  if (d.getTime() > now) d.setTime(now - Math.floor(Math.random() * 3_600_000));
  return d;
}

let seq = 0;
const uid = () => `g${Date.now().toString(36)}${(seq++).toString(36)}`;

/**
 * Build `count` transactions.
 * @param {object} o
 * @param {number} o.count
 * @param {number} o.creditShare     0–1, share of rows that are credits
 * @param {string[]} o.debitCats     keys of DEBIT_CATEGORIES to draw from
 * @param {string[]} o.creditCats    keys of CREDIT_CATEGORIES to draw from
 * @param {string|Date} o.from       start of the date window
 * @param {string|Date} o.to         end of the date window (capped at now)
 * @param {number=} o.minAmount      optional override for every row
 * @param {number=} o.maxAmount
 * @param {string[]=} o.cardIds      cards that may pay card-eligible debits
 * @param {number=} o.cardShare      0–1, share of eligible debits paid by card
 */
export function generateTransactions(o) {
  const count = Math.max(1, Math.min(500, Math.floor(Number(o.count) || 0)));
  const debitCats = (o.debitCats || []).filter((k) => DEBIT_CATEGORIES[k]);
  const creditCats = (o.creditCats || []).filter((k) => CREDIT_CATEGORIES[k]);
  const cardIds = o.cardIds || [];
  const override = Number(o.minAmount) > 0 && Number(o.maxAmount) >= Number(o.minAmount);

  const rows = [];
  for (let i = 0; i < count; i++) {
    let wantCredit = Math.random() < (o.creditShare ?? 0.2);
    if (wantCredit && !creditCats.length) wantCredit = false;
    if (!wantCredit && !debitCats.length) wantCredit = creditCats.length > 0;
    if (!wantCredit && !debitCats.length) break;

    const range = (cat) => (override ? [Number(o.minAmount), Number(o.maxAmount)] : cat.range);
    const date = randomDate(o.from, o.to).toISOString();

    if (wantCredit) {
      const key = pick(creditCats);
      const cat = CREDIT_CATEGORIES[key];
      const [lo, hi] = range(cat);
      rows.push({
        id: uid(),
        dir: "credit",
        category: key,
        title: cat.titles(),
        method: pick(cat.methods),
        amount: round2(between(lo, hi)),
        cardId: null,
        date,
      });
    } else {
      const key = pick(debitCats);
      const cat = DEBIT_CATEGORIES[key];
      const [lo, hi] = range(cat);
      const byCard = cat.card && cardIds.length > 0 && Math.random() < (o.cardShare ?? 0.6);
      const nonCardMethods = cat.methods.filter((m) => m !== "Card");
      rows.push({
        id: uid(),
        dir: "debit",
        category: key,
        title: `${cat.prefix || ""}${pick(cat.merchants)}`,
        // In-person purchases not tied to one of the member's cards read as a
        // plain debit purchase; bills/charity keep their own methods.
        method: byCard ? "Card" : pick(nonCardMethods.length ? nonCardMethods : ["Debit purchase"]),
        amount: round2(between(lo, hi)),
        cardId: byCard ? pick(cardIds) : null,
        date,
      });
    }
  }
  return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Totals for the preview footer.
export function summarize(rows) {
  let credit = 0;
  let debit = 0;
  for (const r of rows) {
    const a = Number(r.amount) || 0;
    if (r.dir === "credit") credit += a;
    else debit += a;
  }
  return { credit: round2(credit), debit: round2(debit), net: round2(credit - debit), count: rows.length };
}
