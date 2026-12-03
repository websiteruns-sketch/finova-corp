"use client";

// Google's website translator, applied to the whole site (except the admin
// console). The app renders English; this translates the page in the browser
// into the visitor's language. Anything marked translate="no" / .notranslate
// (the support chat, the language list itself) is left alone.
//
// Switching language is live — no reload — so a half-filled form survives.
// Going back to English needs a reload (Google can't cleanly un-translate).

import { LANGUAGES } from "@/lib/i18n";
import { BRAND } from "@/lib/data";

const GT_COOKIE = "googtrans";
const INCLUDED = LANGUAGES.map((l) => l.google).filter((c) => c !== "en").join(",");

function setGoogtrans(code) {
  if (typeof document === "undefined") return;
  const host = window.location.hostname;
  const expire = code ? "" : "; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  const v = code ? `/en/${code}` : "";
  document.cookie = `${GT_COOKIE}=${v}; path=/${expire}`;
  // Google also reads a domain-scoped copy; keep both in agreement.
  if (host.includes(".")) document.cookie = `${GT_COOKIE}=${v}; path=/; domain=.${host.replace(/^www\./, "")}${expire}`;
}

// Google rewrites text nodes (wrapping them in <font>), which can make React
// throw when it later removes or reorders a node it no longer owns. These two
// guards are the standard fix for running React alongside page translation.
function patchDom() {
  if (window.__hcbDomPatched || typeof Node !== "function") return;
  window.__hcbDomPatched = true;
  const removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child.parentNode !== this) return child;
    return removeChild.apply(this, arguments);
  };
  const insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (newNode, ref) {
    if (ref && ref.parentNode !== this) return newNode;
    return insertBefore.apply(this, arguments);
  };
}

// Things Google must leave alone: money, account/card numbers (.tabular,
// monospace), bare currency codes ("CAD" would become "scoundrel" in Spanish)
// and the bank's name. Marked with .notranslate as they appear, before
// Google's batched pass reaches them.
const KEEP_EXACT = new Set(
  [BRAND.name, BRAND.short, `${BRAND.short} Support`, BRAND.tagline, "VISA", "Visa", "Mastercard", "SWIFT / BIC", "IBAN"].filter(Boolean)
);
const CODE = /^[A-Z]{3}$/;

function protect(root) {
  if (!root || root.nodeType !== 1) return;
  const els = [root, ...root.querySelectorAll("*")];
  for (const el of els) {
    if (el.classList.contains("notranslate")) continue;
    if (el.classList.contains("tabular") || el.classList.contains("font-mono")) {
      el.classList.add("notranslate");
      continue;
    }
    if (el.children.length === 0) {
      const text = (el.textContent || "").trim();
      if (CODE.test(text) || KEEP_EXACT.has(text)) el.classList.add("notranslate");
    }
  }
}

let observer = null;
function startProtecting() {
  if (observer || typeof MutationObserver === "undefined") return;
  protect(document.body);
  observer = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) protect(n);
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

let loading = null;
function loadGoogle() {
  if (window.google?.translate?.TranslateElement && document.querySelector(".goog-te-combo")) return Promise.resolve();
  if (loading) return loading;
  patchDom();
  startProtecting();
  loading = new Promise((resolve) => {
    window.googleTranslateElementInit = () => {
      // eslint-disable-next-line no-new
      new window.google.translate.TranslateElement(
        { pageLanguage: "en", includedLanguages: INCLUDED, autoDisplay: false },
        "hcb-google-translate"
      );
      resolve();
    };
    if (!document.getElementById("hcb-google-translate")) {
      const holder = document.createElement("div");
      holder.id = "hcb-google-translate";
      holder.style.display = "none";
      document.body.appendChild(holder);
    }
    const s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.body.appendChild(s);
  });
  window.__hcbGoogleTranslate = true;
  return loading;
}

// Switch the page to `code` (a Google language code). Resolves once the
// switch has been requested.
export async function translatePage(code) {
  if (typeof window === "undefined") return;
  if (!code || code === "en") {
    const was = document.cookie.includes(`${GT_COOKIE}=/en/`);
    setGoogtrans(null);
    if (was || window.__hcbGoogleTranslate) window.location.reload();
    return;
  }
  setGoogtrans(code);
  await loadGoogle();
  // The widget's hidden <select> drives the translation; it appears a moment
  // after init.
  for (let i = 0; i < 40; i++) {
    const combo = document.querySelector(".goog-te-combo");
    if (combo) {
      if (combo.value !== code) {
        combo.value = code;
        combo.dispatchEvent(new Event("change"));
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
}
