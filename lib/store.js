"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { getSupabase } from "./supabase/client";
import { mapUser, FRAUD_REASON } from "./map";

export { FRAUD_REASON };

const BankContext = createContext(null);

async function fetchUser(supabase, userId) {
  const [prof, accs, cards, txs, msgs, notifs, acts] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("accounts").select("*").eq("user_id", userId).order("created_at"),
    supabase.from("cards").select("*").eq("user_id", userId).order("created_at"),
    supabase.from("transactions").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("messages").select("*").eq("user_id", userId).order("created_at"),
    supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("activity").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(200),
  ]);
  if (prof.error) console.error("[fetchUser] profiles error:", prof.error.message);
  if (accs.error) console.error("[fetchUser] accounts error:", accs.error.message);
  if (!prof.data) {
    console.warn("[fetchUser] no profile row for", userId);
    return null;
  }
  return mapUser(prof.data, accs.data, cards.data, txs.data, msgs.data, notifs.data, acts.data);
}

/* ---------- Provider ---------- */
export function BankProvider({ children }) {
  const supabase = getSupabase();
  const [state, setState] = useState(null); // current user's data
  const [session, setSession] = useState(null); // { userId, email }
  const [hydrated, setHydrated] = useState(false);
  const uidRef = useRef(null);
  const bootstrappedRef = useRef(false);

  const refresh = useCallback(async () => {
    const id = uidRef.current;
    if (!id) {
      setState(null);
      return;
    }
    const u = await fetchUser(supabase, id);
    // If the profile exists but has no accounts, something went wrong in
    // bootstrap (cookie race, trigger not fired, etc). Try once more.
    if (u && u.accounts.length === 0) {
      console.warn("[store] no accounts — re-bootstrapping");
      try {
        const res = await fetch("/api/bootstrap", { method: "POST" });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          console.error("[store] bootstrap retry failed:", res.status, err.error);
        }
      } catch (e) {
        console.error("[store] bootstrap retry network error:", e);
      }
      const u2 = await fetchUser(supabase, id);
      setState(u2);
      return;
    }
    setState(u);
  }, [supabase]);

  // Session bootstrap + auth listener
  useEffect(() => {
    if (!supabase) {
      setHydrated(true);
      return;
    }
    let subscription;
    (async () => {
      const {
        data: { session: s },
      } = await supabase.auth.getSession();
      if (s?.user) {
        uidRef.current = s.user.id;
        setSession({ userId: s.user.id, email: s.user.email, phone: s.user.user_metadata?.phone || null });
        if (!bootstrappedRef.current) {
          bootstrappedRef.current = true;
          await fetch("/api/bootstrap", { method: "POST" }).catch(() => {});
        }
        await refresh();
      }
      setHydrated(true);

      const { data } = supabase.auth.onAuthStateChange(async (_event, s2) => {
        if (s2?.user) {
          const changed = uidRef.current !== s2.user.id;
          uidRef.current = s2.user.id;
          setSession({ userId: s2.user.id, email: s2.user.email, phone: s2.user.user_metadata?.phone || null });
          if (changed || !bootstrappedRef.current) {
            bootstrappedRef.current = true;
            await fetch("/api/bootstrap", { method: "POST" }).catch(() => {});
          }
          await refresh();
        } else {
          uidRef.current = null;
          bootstrappedRef.current = false;
          setSession(null);
          setState(null);
        }
      });
      subscription = data.subscription;
    })();
    return () => subscription?.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Realtime: refresh on any change to the user's rows
  useEffect(() => {
    if (!session?.userId) return;
    const id = session.userId;
    const tables = ["accounts", "cards", "transactions", "messages", "notifications"];
    const ch = supabase.channel(`user-${id}`);
    tables.forEach((table) => {
      ch.on("postgres_changes", { event: "*", schema: "public", table, filter: `user_id=eq.${id}` }, () => refresh());
    });
    ch.on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${id}` }, () => refresh());
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.userId]);

  /* ---------- activity trail ---------- */
  // Records what the member did — including attempts that never became a
  // transaction (tried to send money, blocked by a suspension, wrong PIN).
  // Fire-and-forget: a failed write must never break the flow being logged.
  const logActivity = useCallback(
    async (entry = {}) => {
      const id = entry.userId || uidRef.current;
      if (!supabase || !id || !entry.title) return;
      try {
        await supabase.from("activity").insert({
          user_id: id,
          kind: entry.kind || "info",
          title: entry.title,
          detail: entry.detail || null,
          amount: entry.amount == null || entry.amount === "" ? null : Number(entry.amount),
          currency: entry.currency || null,
          method: entry.method || null,
          status: entry.status || "info",
          meta: entry.meta || {},
        });
      } catch (e) {
        /* logging is best-effort */
      }
    },
    [supabase]
  );

  /* ---------- auth ---------- */
  const login = useCallback(
    async (email, password) => {
      if (!supabase) return { ok: false, error: "Service is not configured yet." };
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(email).trim(),
        password,
      });
      if (!error && data?.user) {
        // Logged server-side so the entry carries the country, region and city
        // the request actually came from — the browser can't see its own public
        // IP, and anything it claimed would be worthless in an audit trail.
        fetch("/api/signin", { method: "POST" }).catch(() => {});
      }
      return { ok: !error, error: error?.message || null };
    },
    [supabase, logActivity]
  );

  const signup = useCallback(async ({ name, email, password, meta = {} }) => {
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, meta }),
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) return { ok: false, exists: !!r.exists, error: r.error || "Could not create account." };
      // Auto-login after signup (no email verification required).
      if (supabase) {
        const { error: loginErr } = await supabase.auth.signInWithPassword({ email, password });
        if (loginErr) return { ok: true, needsVerification: false, autoLoginFailed: true };
      }
      return { ok: true, needsVerification: false };
    } catch (e) {
      return { ok: false, error: "Network error. Check your connection and try again." };
    }
  }, [supabase]);

  const resendVerification = useCallback(async (email) => {
    try {
      const res = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const r = await res.json().catch(() => ({}));
      return res.ok ? { ok: true, message: r.message } : { ok: false, error: r.error || "Could not resend right now." };
    } catch (e) {
      return { ok: false, error: "Network error. Check your connection and try again." };
    }
  }, []);

  const logout = useCallback(async () => {
    await logActivity({ kind: "auth", title: "Signed out", status: "info" });
    try {
      sessionStorage.removeItem("mw_unlocked");
    } catch (e) {}
    if (supabase) await supabase.auth.signOut();
  }, [supabase, logActivity]);

  /* ---------- current-user writes (RLS) ---------- */
  const patchProfile = useCallback(
    async (patch) => {
      const id = uidRef.current;
      if (!id) return;
      await supabase.from("profiles").update(patch).eq("id", id);
      await refresh();
    },
    [supabase, refresh]
  );

  const setActiveAccount = useCallback(
    (accId) => {
      setState((s) => (s ? { ...s, prefs: { ...s.prefs, activeAccountId: accId } } : s));
      return patchProfile({ active_account_id: accId });
    },
    [patchProfile]
  );

  const toggleHideBalance = useCallback(() => {
    let next = false;
    setState((s) => {
      if (!s) return s;
      next = !s.prefs.hideBalance;
      return { ...s, prefs: { ...s.prefs, hideBalance: next } };
    });
    return patchProfile({ hide_balance: next });
  }, [patchProfile]);

  const changePin = useCallback((pin) => patchProfile({ pin: String(pin) }), [patchProfile]);

  // Finish the new-member welcome walkthrough (shown once, after approval).
  const completeOnboarding = useCallback(() => {
    setState((s) => (s ? { ...s, onboarded: true } : s));
    return patchProfile({ onboarded: true });
  }, [patchProfile]);

  const updateCurrentProfile = useCallback(
    (patch) => {
      const db = {};
      if (patch.name !== undefined) db.name = patch.name;
      if (patch.avatar !== undefined) db.avatar_url = patch.avatar || null;
      return patchProfile(db);
    },
    [patchProfile]
  );

  const markNotificationsRead = useCallback(async () => {
    const id = uidRef.current;
    if (!id) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", id).eq("read", false);
    await refresh();
  }, [supabase, refresh]);

  const markNotificationRead = useCallback(
    async (nid) => {
      await supabase.from("notifications").update({ read: true }).eq("id", nid);
      await refresh();
    },
    [supabase, refresh]
  );

  const markMessagesRead = useCallback(async () => {
    const id = uidRef.current;
    if (!id) return;
    await supabase.from("messages").update({ read: true }).eq("user_id", id).eq("sender", "admin").eq("read", false);
    await refresh();
  }, [supabase, refresh]);

  const toggleFreezeCard = useCallback(
    async (cardId) => {
      const card = state?.cards.find((c) => c.id === cardId);
      if (!card) return;
      await supabase.from("cards").update({ frozen: !card.frozen }).eq("id", cardId);
      await logActivity({
        kind: "card",
        title: card.frozen ? "Unfroze a card" : "Froze a card",
        detail: `${card.label} ···· ${String(card.number).slice(-4)}`,
        status: "info",
      });
      await refresh();
    },
    [supabase, refresh, state, logActivity]
  );

  const sendSupportMessage = useCallback(
    async (payload) => {
      const { text = "", attachments = [] } =
        typeof payload === "string" ? { text: payload } : payload || {};
      const t = String(text).trim();
      if (!t && attachments.length === 0) return;
      const id = uidRef.current;
      if (!id) return;
      await supabase.from("messages").insert({
        user_id: id,
        sender: "user",
        author: state?.name || "You",
        body: t,
        attachments,
        // Unread until support opens the thread — this is what drives the
        // read receipt the member sees on their own message.
        read: false,
      });
      // Nudge support by email. Fire-and-forget — the message is already sent,
      // and a mail failure must never surface to the member.
      fetch("/api/notify", { method: "POST" }).catch(() => {});
      await refresh();
    },
    [supabase, refresh, state]
  );

  const sendMoney = useCallback(
    async ({ fromAccountId, payee, amount, method, memo }) => {
      const acc = state?.accounts.find((a) => a.id === fromAccountId);
      const { data, error } = await supabase.rpc("perform_transfer", {
        p_from_account: fromAccountId,
        p_amount: Number(amount),
        p_method: method,
        p_memo: memo || "",
        p_payee: payee,
      });
      if (error) {
        // The RPC rolls back on failure, so its own activity row goes with it —
        // record the failed attempt from here instead.
        await logActivity({
          kind: "transfer",
          title: "Transfer failed",
          detail: `To ${payee?.name || "Recipient"} — ${error.message}`,
          amount,
          currency: acc?.currency || null,
          method,
          status: "failed",
        });
        return { ok: false, error: error.message };
      }
      await refresh();
      return { ok: true, txId: data?.id };
    },
    [supabase, refresh, state, logActivity]
  );

  const requestMoney = useCallback(
    async ({ accountId, from, amount } = {}) => {
      const acc = state?.accounts.find((a) => a.id === accountId);
      await logActivity({
        kind: "request",
        title: "Requested money",
        detail: from ? `Request sent to ${from}` : "Payment request created",
        amount,
        currency: acc?.currency || null,
        method: "Request",
        status: "info",
      });
      return { ok: true };
    },
    [state, logActivity]
  );

  const verifyPin = useCallback(
    (pin) => (state?.prefs?.pin || "1990") === String(pin),
    [state]
  );

  const value = {
    hydrated,
    session,
    state,
    refresh,
    actions: {
      login,
      signup,
      logout,
      resendVerification,
      setActiveAccount,
      toggleHideBalance,
      changePin,
      completeOnboarding,
      updateCurrentProfile,
      markNotificationsRead,
      markNotificationRead,
      markMessagesRead,
      toggleFreezeCard,
      sendSupportMessage,
      sendMoney,
      requestMoney,
      verifyPin,
      logActivity,
    },
  };

  return <BankContext.Provider value={value}>{children}</BankContext.Provider>;
}

export function useBank() {
  const ctx = useContext(BankContext);
  if (!ctx) throw new Error("useBank must be used within BankProvider");
  return ctx;
}

/* ---------- selectors ---------- */
export function useAccounts() {
  const { state } = useBank();
  return state?.accounts || [];
}
export function useActiveAccount() {
  const { state } = useBank();
  if (!state) return null;
  return state.accounts.find((a) => a.id === state.prefs.activeAccountId) || state.accounts[0];
}
export function useUnreadCount() {
  const { state } = useBank();
  return state?.notifications.filter((n) => !n.read).length || 0;
}
export function useUnreadMessages() {
  const { state } = useBank();
  return state?.messages.filter((m) => m.from === "admin" && !m.read).length || 0;
}
