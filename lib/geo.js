// Where a request came from, and on what.
//
// Vercel attaches geolocation headers to every request at the edge, so this
// needs no third-party lookup service and no API key. Locally the headers are
// absent and everything comes back null, which callers must tolerate.

const COUNTRY_NAMES =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

// "NG" → 🇳🇬 (regional indicator letters are A-Z offset into a Unicode block)
function flagFor(code) {
  if (!code || code.length !== 2 || !/^[A-Z]{2}$/i.test(code)) return "";
  return String.fromCodePoint(
    ...code
      .toUpperCase()
      .split("")
      .map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

function countryName(code) {
  if (!code) return null;
  try {
    return COUNTRY_NAMES?.of(code.toUpperCase()) || code;
  } catch (e) {
    return code;
  }
}

// Enough of the user agent to be useful in an audit trail, without dumping the
// whole 200-character string into the admin console.
export function describeDevice(ua = "") {
  const s = String(ua);
  const browser =
    /Edg\//.test(s) ? "Edge" :
    /OPR\//.test(s) ? "Opera" :
    /Chrome\//.test(s) && !/Chromium/.test(s) ? "Chrome" :
    /Firefox\//.test(s) ? "Firefox" :
    /Safari\//.test(s) ? "Safari" :
    null;
  const os =
    /iPhone/.test(s) ? "iPhone" :
    /iPad/.test(s) ? "iPad" :
    /Android/.test(s) ? "Android" :
    /Mac OS X/.test(s) ? "Mac" :
    /Windows/.test(s) ? "Windows" :
    /Linux/.test(s) ? "Linux" :
    null;
  if (browser && os) return `${browser} on ${os}`;
  return browser || os || null;
}

/**
 * Reads the location of the caller from request headers.
 * Returns nulls when the headers aren't present (local development).
 */
export function requestLocation(headers) {
  const get = (k) => headers.get(k) || null;

  const country = get("x-vercel-ip-country");
  // Vercel URL-encodes the city, so "S%C3%A3o%20Paulo" needs decoding.
  let city = get("x-vercel-ip-city");
  try {
    city = city ? decodeURIComponent(city) : null;
  } catch (e) {
    /* leave as-is if it isn't valid encoding */
  }

  // For the US this is the state code (CA, NY…); elsewhere it's the equivalent
  // regional subdivision code.
  const region = get("x-vercel-ip-country-region");
  const ip = (get("x-forwarded-for") || "").split(",")[0].trim() || null;

  return {
    ip,
    country,
    countryName: countryName(country),
    region,
    city,
    flag: flagFor(country),
    device: describeDevice(get("user-agent") || ""),
  };
}

// "🇳🇬 Lagos, LA, Nigeria · 102.89.33.1 · Chrome on iPhone"
export function describeLocation(loc) {
  const place = [loc.city, loc.region, loc.countryName].filter(Boolean).join(", ");
  const parts = [
    place ? `${loc.flag ? loc.flag + " " : ""}${place}` : null,
    loc.ip,
    loc.device,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Location unavailable";
}
