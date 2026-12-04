"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useBank } from "@/lib/store";
import { formatMoney, currencySymbol, maskNumber, getLocale } from "@/lib/format";
import { Icon } from "./icons";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { t } from "@/lib/i18n";

// Live clock for the hero card.
function useClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function BalanceCarousel() {
  const { state, actions, refresh } = useBank();
  const scroller = useRef(null);
  const now = useClock();
  const [fixing, setFixing] = useState(false);
  const [fixError, setFixError] = useState("");
  const hide = state?.prefs.hideBalance;
  const accounts = state?.accounts || [];
  const activeId = state?.prefs.activeAccountId;
  const activeIndex = Math.max(
    0,
    accounts.findIndex((a) => a.id === activeId)
  );

  // Track active card on scroll and sync to store.
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const acc = accounts[idx];
    if (acc && acc.id !== activeId) actions.setActiveAccount(acc.id);
  };

  const jumpTo = (i) => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  const handleFix = async () => {
    setFixing(true);
    setFixError("");
    try {
      const res = await fetch("/api/bootstrap", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFixError(data.error || `Bootstrap failed (${res.status})`);
      } else {
        await refresh();
      }
    } catch (e) {
      setFixError(e.message || "Network error");
    } finally {
      setFixing(false);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="px-4">
        <div className="flex flex-col items-center justify-center rounded-[28px] bg-linear-to-br from-brand-600 to-brand-800 p-8 text-center text-white shadow-hero">
          <Icon.Wallet className="mb-3 size-10 text-white/60" />
          <p className="text-lg font-semibold">Setting up your account…</p>
          <p className="mt-1 text-sm text-white/70">Your balance will appear here shortly.</p>
          <Button
            onClick={handleFix}
            disabled={fixing}
            size="sm"
            className="mt-4 rounded-full bg-white text-brand-800 hover:bg-white/90"
          >
            {fixing ? "Setting up…" : "Set up my account"}
          </Button>
          {fixError && (
            <p className="mt-3 text-xs text-red-200">
              {fixError}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="px-4">
      {/* currency switcher */}
      {accounts.length > 1 && (
        <ToggleGroup
          value={[accounts[activeIndex]?.id]}
          onValueChange={(v) => {
            const i = accounts.findIndex((a) => a.id === v[0]);
            if (i >= 0) jumpTo(i);
          }}
          variant="outline"
          size="sm"
          spacing={1.5}
          className="no-scrollbar mb-3 flex-nowrap overflow-x-auto px-1"
        >
          {accounts.map((a) => (
            <ToggleGroupItem key={a.id} value={a.id} className="shrink-0 rounded-full bg-card px-3.5">
              <span translate="no" className="notranslate">{a.currency}</span> <span className="font-normal opacity-60">· {a.label.replace(a.currency, "").trim() || a.type}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <div
        ref={scroller}
        onScroll={onScroll}
        className="no-scrollbar snap-x-mandatory flex gap-3 overflow-x-auto"
      >
        {accounts.map((acc) => (
          <HeroCard key={acc.id} acc={acc} hide={hide} now={now} onToggleHide={actions.toggleHideBalance} />
        ))}
      </div>
      {accounts.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label="Account pages">
          {accounts.map((a, i) => (
            <button
              key={a.id}
              onClick={() => jumpTo(i)}
              aria-label={`Go to ${a.label}`}
              aria-current={i === activeIndex}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                i === activeIndex ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function HeroCard({ acc, hide, now, onToggleHide }) {
  const dateStr = now
    ? now.toLocaleDateString(getLocale(), { weekday: "short", day: "numeric", month: "short" })
    : "";
  const [whole, cents] = formatMoney(acc.balance, acc.currency, { hide }).split(/(?=\.\d{2}$)/);
  return (
    <div className="snap-center w-full shrink-0">
      <div className={`relative overflow-hidden rounded-[28px] bg-linear-to-br ${acc.gradient} p-5 text-white shadow-hero`}>
        {/* texture + glow */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] bg-[radial-gradient(#fff_1px,transparent_1px)] bg-size-[4px_4px]" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent-400/20 blur-3xl" />
        <svg className="pointer-events-none absolute -bottom-6 right-0 h-28 w-72 text-white/6" viewBox="0 0 300 100" fill="none" aria-hidden="true">
          <path d="M0 60c25-20 50-20 75 0s50 20 75 0 50-20 75 0 50 20 75 0" stroke="currentColor" strokeWidth="14" />
        </svg>

        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/55">{acc.label}</p>
            <p className="mt-0.5 text-[11px] text-white/40" suppressHydrationWarning>{dateStr}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/85 ring-1 ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-400" /> <span translate="no" className="notranslate">{acc.currency}</span>
          </span>
        </div>

        <div className="relative mt-6 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] text-white/50">{t("card.availableBalance")}</p>
            <p className="tabular mt-1 truncate text-[34px] font-semibold leading-none tracking-[-0.03em]">
              {whole}
              {cents && <span className="text-[22px] text-white/45">{cents}</span>}
            </p>
          </div>
          <Button
            onClick={onToggleHide}
            aria-label={hide ? t("card.showBalance") : t("card.hideBalance")}
            variant="ghost"
            size="icon-lg"
            className="rounded-full bg-white/10 text-white ring-1 ring-white/10 hover:bg-white/20 hover:text-white"
          >
            {hide ? <Icon.EyeOff /> : <Icon.Eye />}
          </Button>
        </div>

        {/* card actions */}
        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <Button
            render={<Link href="/history" />}
            nativeButton={false}
            size="lg"
            className="h-11 rounded-xl bg-white text-[13px] font-semibold text-brand-800 hover:bg-white/90"
          >
            <Icon.History data-icon="inline-start" /> {t("card.transactions")}
          </Button>
          <Button
            render={<Link href="/receive" />}
            nativeButton={false}
            size="lg"
            variant="ghost"
            className="h-11 rounded-xl bg-white/15 text-[13px] font-semibold text-white ring-1 ring-white/15 hover:bg-white/25 hover:text-white"
          >
            <Icon.Plus data-icon="inline-start" /> {t("card.topUp")}
          </Button>
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-white/10 pt-4">
          <div className="flex items-center gap-2 text-[13px]">
            <Icon.Shield className="h-4 w-4 text-accent-400" />
            <span className="tabular font-mono text-white/75">{maskNumber(acc.number, 4)}</span>
          </div>
          <Link href="/account" className="inline-flex items-center gap-1 text-[12px] font-semibold text-white/80 hover:text-white">
            {t("card.details")} <Icon.ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
