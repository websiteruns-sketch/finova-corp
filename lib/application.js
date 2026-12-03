// The account application (phases 2–3 of signup), described as data so the
// member's wizard, the server that validates a submission and the admin
// review screen all agree on what's asked and what's required.
//
// Phase 1 (create a login + verify email) happens on /signup. Everything here
// is filled in after the applicant's first sign-in.
//
// Field `type`s: text · date · select · radio · multi · country · phone ·
// textarea · number. Option labels live in the locale files under
// `app.opt.<options>.<value>`; field labels under `app.f.<key>`.

export const OPTIONS = {
  title: ["mr", "ms", "mrs", "mx", "dr"],
  yesNo: ["no", "yes"],
  residentialStatus: ["own", "rent", "family", "other"],
  yearsAtAddress: ["lt1", "1to3", "3to5", "5plus"],
  employmentStatus: ["employed", "selfEmployed", "unemployed", "student", "retired"],
  industry: [
    "finance", "technology", "healthcare", "education", "construction", "retail", "hospitality",
    "manufacturing", "realEstate", "legal", "government", "agriculture", "transport", "media",
    "energy", "nonprofit", "other",
  ],
  annualIncome: ["lt25k", "25to50k", "50to100k", "100to250k", "250kplus"],
  sourceOfFunds: ["salary", "business", "investments", "savings", "inheritance", "pension", "other"],
  expectedMonthly: ["lt1k", "1to5k", "5to20k", "20to100k", "100kplus"],
  purpose: ["everyday", "savings", "international", "business", "investments", "payroll"],
  idType: ["passport", "driverLicense", "nationalId", "residencePermit"],
  poaType: ["utilityBill", "bankStatement", "taxLetter", "lease"],
  legalForm: ["llc", "corporation", "partnership", "soleProprietor", "nonprofit", "other"],
  annualTurnover: ["lt100k", "100kto1m", "1to5m", "5to25m", "25mplus"],
  employees: ["1to10", "11to50", "51to250", "250plus"],
  businessFunds: ["revenue", "investment", "loans", "ownerFunds", "other"],
  businessPurpose: ["operations", "payroll", "suppliers", "international", "treasury", "collections"],
};

// Uploadable documents. `capture` opens the front camera on phones.
export const DOCS = {
  id_front: { image: true },
  id_back: { image: true },
  selfie: { image: true, capture: "user" },
  proof_of_address: {},
  certificate_incorporation: {},
  proof_business_address: {},
  ownership_structure: {},
};

const employed = (d) => d.employmentStatus === "employed" || d.employmentStatus === "selfEmployed";
const isYes = (k) => (d) => d[k] === "yes";
const notPassport = (d) => d.idType && d.idType !== "passport";

const IDENTITY = {
  id: "identity",
  phase: 3,
  fields: [
    { k: "idType", type: "radio", options: "idType", required: true },
    { k: "idNumber", type: "text", required: true, half: true },
    { k: "idCountry", type: "country", required: true, half: true },
    { k: "idExpiry", type: "date", required: true, rule: "future", half: true },
  ],
  docs: [
    { type: "id_front", required: true },
    { type: "id_back", required: notPassport, when: notPassport },
  ],
};
const SELFIE = { id: "selfie", phase: 3, fields: [], docs: [{ type: "selfie", required: true }] };
const SECURITY = { id: "security", phase: 3, custom: true };
const REVIEW = { id: "review", phase: 3, custom: true };

const INDIVIDUAL = [
  {
    id: "personal",
    phase: 2,
    fields: [
      { k: "title", type: "select", options: "title", required: true, half: true },
      { k: "firstName", type: "text", required: true, half: true },
      { k: "middleName", type: "text", half: true },
      { k: "lastName", type: "text", required: true, half: true },
      { k: "dob", type: "date", required: true, rule: "adult", half: true },
      { k: "phone", type: "phone", required: true, half: true },
      { k: "nationality", type: "country", required: true, half: true },
      { k: "countryOfBirth", type: "country", required: true, half: true },
    ],
  },
  {
    id: "address",
    phase: 2,
    fields: [
      { k: "street", type: "text", required: true },
      { k: "street2", type: "text" },
      { k: "city", type: "text", required: true, half: true },
      { k: "region", type: "text", half: true },
      { k: "postalCode", type: "text", required: true, half: true },
      { k: "country", type: "country", required: true, half: true },
      { k: "residentialStatus", type: "radio", options: "residentialStatus", required: true },
      { k: "yearsAtAddress", type: "select", options: "yearsAtAddress", required: true, half: true },
    ],
  },
  {
    id: "employment",
    phase: 2,
    fields: [
      { k: "employmentStatus", type: "radio", options: "employmentStatus", required: true },
      { k: "occupation", type: "text", required: employed, when: employed, half: true },
      { k: "employer", type: "text", required: (d) => d.employmentStatus === "employed", when: employed, half: true },
      { k: "industry", type: "select", options: "industry", required: employed, when: employed, half: true },
      { k: "annualIncome", type: "select", options: "annualIncome", required: true, half: true },
      { k: "sourceOfFunds", type: "multi", options: "sourceOfFunds", required: true },
      { k: "expectedMonthly", type: "select", options: "expectedMonthly", required: true, half: true },
      { k: "purpose", type: "multi", options: "purpose", required: true },
    ],
  },
  {
    id: "tax",
    phase: 2,
    fields: [
      { k: "taxCountry", type: "country", required: true, half: true },
      { k: "taxId", type: "text", required: true, half: true },
      { k: "usPerson", type: "radio", options: "yesNo", required: true },
      { k: "pep", type: "radio", options: "yesNo", required: true },
      { k: "pepDetails", type: "textarea", required: isYes("pep"), when: isYes("pep") },
    ],
  },
  IDENTITY,
  SELFIE,
  {
    id: "proofOfAddress",
    phase: 3,
    fields: [{ k: "poaType", type: "select", options: "poaType", required: true }],
    docs: [{ type: "proof_of_address", required: true }],
  },
  SECURITY,
  REVIEW,
];

const CORPORATE = [
  {
    id: "company",
    phase: 2,
    fields: [
      { k: "companyName", type: "text", required: true },
      { k: "tradingName", type: "text", half: true },
      { k: "regNumber", type: "text", required: true, half: true },
      { k: "legalForm", type: "select", options: "legalForm", required: true, half: true },
      { k: "incorporationDate", type: "date", required: true, rule: "past", half: true },
      { k: "incorporationCountry", type: "country", required: true, half: true },
      { k: "industry", type: "select", options: "industry", required: true, half: true },
      { k: "taxId", type: "text", required: true, half: true },
      { k: "phone", type: "phone", required: true, half: true },
      { k: "website", type: "text" },
    ],
  },
  {
    id: "companyAddress",
    phase: 2,
    fields: [
      { k: "street", type: "text", required: true },
      { k: "street2", type: "text" },
      { k: "city", type: "text", required: true, half: true },
      { k: "region", type: "text", half: true },
      { k: "postalCode", type: "text", required: true, half: true },
      { k: "country", type: "country", required: true, half: true },
      { k: "sameOperating", type: "radio", options: "yesNo", required: true },
      { k: "opStreet", type: "text", required: isNo("sameOperating"), when: isNo("sameOperating") },
      { k: "opCity", type: "text", required: isNo("sameOperating"), when: isNo("sameOperating"), half: true },
      { k: "opPostalCode", type: "text", required: isNo("sameOperating"), when: isNo("sameOperating"), half: true },
      { k: "opCountry", type: "country", required: isNo("sameOperating"), when: isNo("sameOperating") },
    ],
  },
  {
    id: "businessProfile",
    phase: 2,
    fields: [
      { k: "annualTurnover", type: "select", options: "annualTurnover", required: true, half: true },
      { k: "employees", type: "select", options: "employees", required: true, half: true },
      { k: "businessFunds", type: "multi", options: "businessFunds", required: true },
      { k: "expectedMonthly", type: "select", options: "expectedMonthly", required: true, half: true },
      { k: "businessPurpose", type: "multi", options: "businessPurpose", required: true },
      { k: "countries", type: "textarea" },
    ],
  },
  {
    id: "representative",
    phase: 2,
    fields: [
      { k: "repFirstName", type: "text", required: true, half: true },
      { k: "repLastName", type: "text", required: true, half: true },
      { k: "repRole", type: "text", required: true, half: true },
      { k: "repOwnership", type: "number", required: true, half: true },
      { k: "repDob", type: "date", required: true, rule: "adult", half: true },
      { k: "repNationality", type: "country", required: true, half: true },
      { k: "usPerson", type: "radio", options: "yesNo", required: true },
      { k: "pep", type: "radio", options: "yesNo", required: true },
      { k: "pepDetails", type: "textarea", required: isYes("pep"), when: isYes("pep") },
    ],
  },
  IDENTITY,
  SELFIE,
  {
    id: "companyDocs",
    phase: 3,
    fields: [],
    docs: [
      { type: "certificate_incorporation", required: true },
      { type: "proof_business_address", required: true },
      { type: "ownership_structure" },
    ],
  },
  SECURITY,
  REVIEW,
];

function isNo(k) {
  return (d) => d[k] === "no";
}

export function stepsFor(accountType) {
  return accountType === "corporate" ? CORPORATE : INDIVIDUAL;
}

const resolve = (v, data) => (typeof v === "function" ? v(data) : !!v);
export const isShown = (item, data) => (item.when ? item.when(data) : true);

function yearsSince(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return NaN;
  const now = new Date();
  let y = now.getFullYear() - d.getFullYear();
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) y -= 1;
  return y;
}

// Problems with one step, as { fieldKey | docType: errorCode }. Empty = valid.
// Error codes map to `app.err.<code>` strings.
export function validateStep(step, data = {}, documents = []) {
  const errors = {};
  for (const f of step.fields || []) {
    if (!isShown(f, data)) continue;
    const v = data[f.k];
    const empty = v == null || (Array.isArray(v) ? v.length === 0 : String(v).trim() === "");
    if (empty) {
      if (resolve(f.required, data)) errors[f.k] = f.type === "multi" ? "pickOne" : "required";
      continue;
    }
    if (f.type === "date") {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) errors[f.k] = "date";
      else if (f.rule === "adult" && !(yearsSince(v) >= 18)) errors[f.k] = "adult";
      else if (f.rule === "future" && d <= new Date()) errors[f.k] = "expired";
      else if (f.rule === "past" && d > new Date()) errors[f.k] = "past";
      else if (yearsSince(v) > 120) errors[f.k] = "date";
    }
    if (f.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 100) errors[f.k] = "percent";
    }
    if (f.type === "phone" && String(v).replace(/\D/g, "").length < 7) errors[f.k] = "phone";
  }
  for (const d of step.docs || []) {
    if (!isShown(d, data)) continue;
    if (resolve(d.required, data) && !documents.some((x) => x.type === d.type)) errors[d.type] = "document";
  }
  return errors;
}

// Every form step (not PIN / review) with its problems, for the server and
// the review page.
export function validateApplication(accountType, data, documents) {
  const out = [];
  for (const step of stepsFor(accountType)) {
    if (step.custom) continue;
    const errors = validateStep(step, data, documents);
    if (Object.keys(errors).length) out.push({ step: step.id, errors });
  }
  return out;
}

// Display name for the profile once submitted.
export function applicantName(accountType, data) {
  if (accountType === "corporate") return String(data.companyName || "").trim();
  return [data.firstName, data.middleName, data.lastName].map((s) => String(s || "").trim()).filter(Boolean).join(" ");
}

// Field keys the server accepts (anything else is dropped).
export function allowedKeys(accountType) {
  const keys = new Set(["declAccurate", "declConsent", "declTerms", "signature"]);
  for (const step of stepsFor(accountType)) for (const f of step.fields || []) keys.add(f.k);
  return keys;
}

// ISO 3166-1 alpha-2. Names come from Intl.DisplayNames in the member's
// language, so the list never needs translating.
export const COUNTRY_CODES = (
  "AF AX AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BR IO " +
  "BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG " +
  "SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT VA HN HK " +
  "HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR XK KW KG LA LV LB LS LR LY LI LT LU MO MG " +
  "MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP " +
  "NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC " +
  "SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG " +
  "UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW"
).split(" ");

export function countryName(code, locale = "en-US") {
  if (!code) return "";
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}
