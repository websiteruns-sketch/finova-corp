"use client";

// Thin client for the admin API. All admin mutations/reads go through here.
export async function adminApi(action, payload = {}) {
  let res;
  try {
    res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
  } catch (e) {
    return { ok: false, error: "Network error" };
  }
  let json = {};
  try {
    json = await res.json();
  } catch (e) {
    /* ignore */
  }
  if (!res.ok) return { ok: false, error: json.error || `Error ${res.status}` };
  return { ok: true, ...json };
}
