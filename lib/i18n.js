// Language support.
//
// The app's own text is written once, in English (lib/locales/en.js, read
// through t()). Every other language is produced by Google's website
// translator in the browser (components/GoogleTranslate.js), across the whole
// site — marketing pages, sign-up and the member app. The admin console stays
// in English.
//
// Note: Google's translator works by sending the text on screen to Google,
// including names and balances in the member app.
import en from "./locales/en";

// Languages offered in the switcher. `locale` is what's stored (cookie,
// profile); `google` is Google Translate's code. English keeps "en-US" so
// existing profiles (column default "en-US") stay valid.
export const LANGUAGES = [
  { locale: "en-US", google: "en", label: "English", native: "English" },
  { locale: "es", google: "es", label: "Spanish", native: "Español" },
  { locale: "fr", google: "fr", label: "French", native: "Français" },
  { locale: "de", google: "de", label: "German", native: "Deutsch" },
  { locale: "it", google: "it", label: "Italian", native: "Italiano" },
  { locale: "pt", google: "pt", label: "Portuguese", native: "Português" },
  { locale: "nl", google: "nl", label: "Dutch", native: "Nederlands" },
  { locale: "pl", google: "pl", label: "Polish", native: "Polski" },
  { locale: "ro", google: "ro", label: "Romanian", native: "Română" },
  { locale: "cs", google: "cs", label: "Czech", native: "Čeština" },
  { locale: "hu", google: "hu", label: "Hungarian", native: "Magyar" },
  { locale: "el", google: "el", label: "Greek", native: "Ελληνικά" },
  { locale: "sv", google: "sv", label: "Swedish", native: "Svenska" },
  { locale: "no", google: "no", label: "Norwegian", native: "Norsk" },
  { locale: "da", google: "da", label: "Danish", native: "Dansk" },
  { locale: "fi", google: "fi", label: "Finnish", native: "Suomi" },
  { locale: "ru", google: "ru", label: "Russian", native: "Русский" },
  { locale: "uk", google: "uk", label: "Ukrainian", native: "Українська" },
  { locale: "tr", google: "tr", label: "Turkish", native: "Türkçe" },
  { locale: "ar", google: "ar", label: "Arabic", native: "العربية" },
  { locale: "he", google: "iw", label: "Hebrew", native: "עברית" },
  { locale: "fa", google: "fa", label: "Persian", native: "فارسی" },
  { locale: "ur", google: "ur", label: "Urdu", native: "اردو" },
  { locale: "hi", google: "hi", label: "Hindi", native: "हिन्दी" },
  { locale: "bn", google: "bn", label: "Bengali", native: "বাংলা" },
  { locale: "ta", google: "ta", label: "Tamil", native: "தமிழ்" },
  { locale: "zh-CN", google: "zh-CN", label: "Chinese (Simplified)", native: "简体中文" },
  { locale: "zh-TW", google: "zh-TW", label: "Chinese (Traditional)", native: "繁體中文" },
  { locale: "ja", google: "ja", label: "Japanese", native: "日本語" },
  { locale: "ko", google: "ko", label: "Korean", native: "한국어" },
  { locale: "vi", google: "vi", label: "Vietnamese", native: "Tiếng Việt" },
  { locale: "th", google: "th", label: "Thai", native: "ไทย" },
  { locale: "id", google: "id", label: "Indonesian", native: "Bahasa Indonesia" },
  { locale: "ms", google: "ms", label: "Malay", native: "Bahasa Melayu" },
  { locale: "tl", google: "tl", label: "Filipino", native: "Filipino" },
  { locale: "sw", google: "sw", label: "Swahili", native: "Kiswahili" },
  { locale: "yo", google: "yo", label: "Yoruba", native: "Yorùbá" },
  { locale: "ig", google: "ig", label: "Igbo", native: "Igbo" },
  { locale: "ha", google: "ha", label: "Hausa", native: "Hausa" },
  { locale: "am", google: "am", label: "Amharic", native: "አማርኛ" },
  { locale: "zu", google: "zu", label: "Zulu", native: "isiZulu" },
  { locale: "xh", google: "xh", label: "Xhosa", native: "isiXhosa" },
  { locale: "st", google: "st", label: "Sesotho", native: "Sesotho" },
  { locale: "sn", google: "sn", label: "Shona", native: "chiShona" },
  { locale: "so", google: "so", label: "Somali", native: "Soomaali" },
  { locale: "ny", google: "ny", label: "Chichewa", native: "Chichewa" },
  { locale: "mg", google: "mg", label: "Malagasy", native: "Malagasy" },
  { locale: "rw", google: "rw", label: "Kinyarwanda", native: "Kinyarwanda" },
  { locale: "af", google: "af", label: "Afrikaans", native: "Afrikaans" },
  // ---- more European ----
  { locale: "ca", google: "ca", label: "Catalan", native: "Català" },
  { locale: "eu", google: "eu", label: "Basque", native: "Euskara" },
  { locale: "gl", google: "gl", label: "Galician", native: "Galego" },
  { locale: "bg", google: "bg", label: "Bulgarian", native: "Български" },
  { locale: "hr", google: "hr", label: "Croatian", native: "Hrvatski" },
  { locale: "sr", google: "sr", label: "Serbian", native: "Српски" },
  { locale: "sk", google: "sk", label: "Slovak", native: "Slovenčina" },
  { locale: "sl", google: "sl", label: "Slovenian", native: "Slovenščina" },
  { locale: "lt", google: "lt", label: "Lithuanian", native: "Lietuvių" },
  { locale: "lv", google: "lv", label: "Latvian", native: "Latviešu" },
  { locale: "et", google: "et", label: "Estonian", native: "Eesti" },
  { locale: "is", google: "is", label: "Icelandic", native: "Íslenska" },
  { locale: "ga", google: "ga", label: "Irish", native: "Gaeilge" },
  { locale: "cy", google: "cy", label: "Welsh", native: "Cymraeg" },
  { locale: "mt", google: "mt", label: "Maltese", native: "Malti" },
  { locale: "sq", google: "sq", label: "Albanian", native: "Shqip" },
  { locale: "mk", google: "mk", label: "Macedonian", native: "Македонски" },
  { locale: "bs", google: "bs", label: "Bosnian", native: "Bosanski" },
  { locale: "lb", google: "lb", label: "Luxembourgish", native: "Lëtzebuergesch" },
  { locale: "fy", google: "fy", label: "Frisian", native: "Frysk" },
  // ---- more Asian / Central Asian / Caucasus ----
  { locale: "mr", google: "mr", label: "Marathi", native: "मराठी" },
  { locale: "te", google: "te", label: "Telugu", native: "తెలుగు" },
  { locale: "gu", google: "gu", label: "Gujarati", native: "ગુજરાતી" },
  { locale: "kn", google: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { locale: "ml", google: "ml", label: "Malayalam", native: "മലയാളം" },
  { locale: "pa", google: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { locale: "or", google: "or", label: "Odia", native: "ଓଡ଼ିଆ" },
  { locale: "si", google: "si", label: "Sinhala", native: "සිංහල" },
  { locale: "ne", google: "ne", label: "Nepali", native: "नेपाली" },
  { locale: "km", google: "km", label: "Khmer", native: "ភាសាខ្មែរ" },
  { locale: "lo", google: "lo", label: "Lao", native: "ລາວ" },
  { locale: "my", google: "my", label: "Burmese", native: "မြန်မာ" },
  { locale: "mn", google: "mn", label: "Mongolian", native: "Монгол" },
  { locale: "kk", google: "kk", label: "Kazakh", native: "Қазақша" },
  { locale: "ky", google: "ky", label: "Kyrgyz", native: "Кыргызча" },
  { locale: "tg", google: "tg", label: "Tajik", native: "Тоҷикӣ" },
  { locale: "uz", google: "uz", label: "Uzbek", native: "Oʻzbekcha" },
  { locale: "ps", google: "ps", label: "Pashto", native: "پښتو" },
  { locale: "ka", google: "ka", label: "Georgian", native: "ქართული" },
  { locale: "hy", google: "hy", label: "Armenian", native: "Հայերեն" },
  { locale: "az", google: "az", label: "Azerbaijani", native: "Azərbaycanca" },
  { locale: "be", google: "be", label: "Belarusian", native: "Беларуская" },
  // ---- Americas / Other ----
  { locale: "ht", google: "ht", label: "Haitian Creole", native: "Kreyòl Ayisyen" },
  { locale: "qu", google: "qu", label: "Quechua", native: "Runa Simi" },
  { locale: "gn", google: "gn", label: "Guarani", native: "Avañe'ẽ" },
  { locale: "ay", google: "ay", label: "Aymara", native: "Aymar aru" },
  { locale: "haw", google: "haw", label: "Hawaiian", native: "ʻŌlelo Hawaiʻi" },
  { locale: "mi", google: "mi", label: "Māori", native: "Te Reo Māori" },
  { locale: "sm", google: "sm", label: "Samoan", native: "Gagana Sāmoa" },
  { locale: "eo", google: "eo", label: "Esperanto", native: "Esperanto" },
  { locale: "la", google: "la", label: "Latin", native: "Latina" },
  { locale: "jv", google: "jv", label: "Javanese", native: "Basa Jawa" },
  { locale: "su", google: "su", label: "Sundanese", native: "Basa Sunda" },
  { locale: "ckb", google: "ckb", label: "Sorani Kurdish", native: "کوردیی ناوەندی" },
  { locale: "ku", google: "ku", label: "Kurmanji Kurdish", native: "Kurdî" },
  { locale: "yi", google: "yi", label: "Yiddish", native: "ייִדיש" },
  { locale: "sd", google: "sd", label: "Sindhi", native: "سنڌي" },
];

export const LANG_COOKIE = "hcb_lang";
export const LANG_SRC_COOKIE = "hcb_lang_src";

// Older values (hand-translation era) and region variants → a listed locale.
const ALIASES = {
  "en": "en-US", "en-GB": "en-US", "de-DE": "de", "fr-FR": "fr", "es-ES": "es", "it-IT": "it", "pt-PT": "pt", "pt-BR": "pt",
  "nl-NL": "nl", "zh": "zh-CN", "iw": "he", "fil": "tl", "nb": "no",
};

export function normalizeLocale(value) {
  if (!value) return null;
  const v = String(value);
  if (LANGUAGES.some((l) => l.locale === v)) return v;
  if (ALIASES[v]) return ALIASES[v];
  const base = v.split("-")[0];
  if (LANGUAGES.some((l) => l.locale === base)) return base;
  return ALIASES[base] || null;
}

export function isSupportedLocale(locale) {
  return normalizeLocale(locale) !== null;
}

export function googleCode(locale) {
  const n = normalizeLocale(locale) || "en-US";
  return LANGUAGES.find((l) => l.locale === n).google;
}

/* ---------- Choosing a language ----------
   1. The visitor picked one in the language switcher  → cookie, src "manual"
   2. An admin set one on the member's profile          → profile locale
   3. The country the request came from (Vercel geo)    → cookie, src "auto"
   4. English
   middleware.js writes the "auto" cookie from x-vercel-ip-country. */

// ISO country → a listed locale. Multilingual or English-speaking countries
// (US, CA, CH, IN, NG, ZA…) stay English unless the visitor chooses.
const COUNTRY_LOCALE = {
  // Spanish
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es", EC: "es", GT: "es", CU: "es",
  BO: "es", DO: "es", HN: "es", PY: "es", SV: "es", NI: "es", CR: "es", PA: "es", UY: "es", PR: "es", GQ: "es",
  // French
  FR: "fr", MC: "fr", LU: "fr", SN: "fr", CI: "fr", CM: "fr", ML: "fr", BF: "fr", NE: "fr", BJ: "fr",
  TG: "fr", GA: "fr", CG: "fr", CD: "fr", MG: "fr", HT: "fr", GN: "fr", BI: "fr", TD: "fr",
  // German, Italian, Portuguese, Dutch
  DE: "de", AT: "de", LI: "de", IT: "it", SM: "it", VA: "it",
  PT: "pt", BR: "pt", AO: "pt", MZ: "pt", CV: "pt", GW: "pt", ST: "pt", TL: "pt",
  NL: "nl", BE: "nl", SR: "nl",
  // Rest of Europe
  PL: "pl", RO: "ro", MD: "ro", CZ: "cs", HU: "hu", GR: "el", CY: "el", SE: "sv", NO: "no", DK: "da",
  FI: "fi", RU: "ru", BY: "ru", KZ: "ru", UA: "uk", TR: "tr",
  // Middle East / South Asia
  SA: "ar", AE: "ar", EG: "ar", MA: "ar", DZ: "ar", TN: "ar", IQ: "ar", JO: "ar", KW: "ar", QA: "ar",
  BH: "ar", OM: "ar", LB: "ar", LY: "ar", SY: "ar", YE: "ar", SD: "ar",
  IL: "he", IR: "fa", AF: "fa", PK: "ur", BD: "bn",
  // East / Southeast Asia
  CN: "zh-CN", TW: "zh-TW", HK: "zh-TW", MO: "zh-TW", JP: "ja", KR: "ko", VN: "vi", TH: "th",
  ID: "id", MY: "ms", PH: "tl",
  // Africa
  TZ: "sw", KE: "sw", ET: "am",
};

export function localeForCountry(code) {
  return COUNTRY_LOCALE[String(code || "").toUpperCase()] || "en-US";
}

function readCookie(name) {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}

// Decide the language on the client. `profileLocale` is the member's saved
// language (set at sign-up or by an admin); "en-US" there is the default.
export function resolveLocale(profileLocale) {
  const cookie = normalizeLocale(readCookie(LANG_COOKIE));
  const src = readCookie(LANG_SRC_COOKIE);
  const profile = normalizeLocale(profileLocale);
  if (src === "manual" && cookie) return cookie;
  if (profile && profile !== "en-US") return profile;
  if (cookie) return cookie;
  return "en-US";
}

// Remember an explicit choice from the language switcher for a year.
export function rememberLocale(locale) {
  const n = normalizeLocale(locale);
  if (typeof document === "undefined" || !n) return;
  const max = 60 * 60 * 24 * 365;
  document.cookie = `${LANG_COOKIE}=${encodeURIComponent(n)}; path=/; max-age=${max}; samesite=lax`;
  document.cookie = `${LANG_SRC_COOKIE}=manual; path=/; max-age=${max}; samesite=lax`;
}

// The app's own strings are English; Google translates the rendered page.
// Kept as functions so existing callers (and Intl formatting) keep working.
export function setLanguage() {}

export function getLanguage() {
  return "en";
}

export function languageLabel(locale) {
  const n = normalizeLocale(locale);
  const found = LANGUAGES.find((l) => l.locale === n);
  return found ? found.label : "English";
}

// t("tx.date") → the English string; t("time.minutesAgo", { n: 5 }) fills {n}.
export function t(key, vars) {
  const str = en[key] || key;
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (m, name) => (vars[name] == null ? m : String(vars[name])));
}

// Transaction categories are stored in English ("Groceries"); shown as-is and
// translated with the rest of the page.
export function tCat(category) {
  return category;
}
