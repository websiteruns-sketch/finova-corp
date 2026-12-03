"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useBank } from "./store";
import { googleCode, normalizeLocale, rememberLocale, resolveLocale } from "./i18n";
import { translatePage } from "@/components/GoogleTranslate";

// Holds the visitor's language for the whole site. The app renders English;
// Google's translator (components/GoogleTranslate.js) turns the page into the
// chosen language in the browser. Priority: switcher choice > the member's
// saved language > country > English.

const LanguageContext = createContext({ locale: "en-US", ready: false, setLocale: () => {} });

// The admin console is never translated.
export const isAdminPath = (p = "") => p === "/admin" || p.startsWith("/admin/");

export function LanguageProvider({ children }) {
  const { state } = useBank();
  const profileLocale = state?.prefs?.locale;
  const [locale, setLocaleState] = useState(null);
  const pathname = usePathname();

  // Resolve and apply (again when the member's saved language loads).
  useEffect(() => {
    const next = resolveLocale(profileLocale);
    setLocaleState(next);
    if (!isAdminPath(window.location.pathname)) translatePage(googleCode(next));
  }, [profileLocale]);

  // Entering the admin console from a translated page: reload without Google.
  useEffect(() => {
    if (isAdminPath(pathname) && window.__hcbGoogleTranslate) window.location.reload();
  }, [pathname]);

  const choose = useCallback((next) => {
    const n = normalizeLocale(next) || "en-US";
    rememberLocale(n);
    setLocaleState(n);
    translatePage(googleCode(n));
  }, []);

  return (
    <LanguageContext.Provider value={{ locale: locale || "en-US", ready: locale !== null, setLocale: choose }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
