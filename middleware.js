import { NextResponse } from "next/server";
import { LANG_COOKIE, LANG_SRC_COOKIE, localeForCountry } from "./lib/i18n";

// Pick a language from the country the request comes from (Vercel adds the
// x-vercel-ip-country header at the edge). Only an "auto" choice is touched —
// once someone picks a language in the switcher ("manual"), it sticks. A
// member who travels gets the new country's language on their next visit.
export function middleware(req) {
  const res = NextResponse.next();
  if (req.cookies.get(LANG_SRC_COOKIE)?.value === "manual") return res;

  const country = req.headers.get("x-vercel-ip-country");
  if (!country) return res; // local dev: no geo header

  const locale = localeForCountry(country);
  if (req.cookies.get(LANG_COOKIE)?.value !== locale || !req.cookies.get(LANG_SRC_COOKIE)) {
    const opts = { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" };
    res.cookies.set(LANG_COOKIE, locale, opts);
    res.cookies.set(LANG_SRC_COOKIE, "auto", opts);
  }
  return res;
}

export const config = {
  // Pages only — skip API routes, Next internals and static files.
  matcher: ["/((?!api|_next|brand|people|landing|.*\\..*).*)"],
};
