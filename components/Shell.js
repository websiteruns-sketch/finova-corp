"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo, Avatar } from "./Brand";
import { Icon } from "./icons";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useBank, useUnreadMessages } from "@/lib/store";
import { t } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

// Live status bar (time + signal/battery) — mobile only.
function StatusBar({ dark = false }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    tick();
    const id = setInterval(tick, 1000 * 15);
    return () => clearInterval(id);
  }, []);
  const color = dark ? "text-white" : "text-foreground";
  return (
    <div className={`flex items-center justify-between px-6 pt-3 pb-1 text-[15px] font-semibold ${color}`}>
      <span className="tabular">{time || "—"}</span>
      <div className="flex items-center gap-1.5">
        <svg viewBox="0 0 20 14" className="h-3.5 w-5" fill="currentColor">
          <rect x="0" y="9" width="3" height="5" rx="1" />
          <rect x="5" y="6" width="3" height="8" rx="1" />
          <rect x="10" y="3" width="3" height="11" rx="1" />
          <rect x="15" y="0" width="3" height="14" rx="1" />
        </svg>
        <span className="text-[12px] font-semibold">5G</span>
        <svg viewBox="0 0 28 14" className="h-3.5 w-7" fill="none">
          <rect x="0.5" y="0.5" width="24" height="13" rx="3.5" stroke="currentColor" opacity="0.5" />
          <rect x="2.5" y="2.5" width="15" height="9" rx="2" fill="currentColor" />
          <rect x="26" y="4.5" width="2" height="5" rx="1" fill="currentColor" opacity="0.5" />
        </svg>
      </div>
    </div>
  );
}

const NAV = [
  { href: "/dashboard", key: "nav.home", icon: Icon.Home },
  { href: "/send", key: "nav.send", icon: Icon.Send },
  { href: "/receive", key: "nav.receive", icon: Icon.Receive },
  { href: "/cards", key: "nav.cards", icon: Icon.Card },
  { href: "/history", key: "nav.transactions", icon: Icon.History },
  { href: "/stats", key: "nav.statistics", icon: Icon.Stats },
  { href: "/messages", key: "nav.messages", icon: Icon.Chat },
  { href: "/account", key: "nav.account", icon: Icon.Building },
];

// Desktop-only left navigation — a light panel with a green active state.
function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { state, actions } = useBank();
  const unreadMsgs = useUnreadMessages();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col border-r border-border bg-card px-4 py-6 lg:flex">
      <div className="px-2">
        <Logo />
      </div>
      <p className="mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{t("nav.menu")}</p>
      <nav className="mt-2 flex flex-1 flex-col gap-0.5">
        {NAV.map((item) => {
          const I = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Button
              key={item.href}
              render={<Link href={item.href} />}
              nativeButton={false}
              variant={active ? "secondary" : "ghost"}
              size="lg"
              className={`relative h-10 justify-start gap-3 px-3 ${active ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground"}`}
            >
              {active && <span className="absolute top-2 bottom-2 -left-4 w-[3px] rounded-r-full bg-primary" />}
              <I data-icon="inline-start" className={active ? "text-primary" : ""} />
              <span className="flex-1 text-left">{t(item.key)}</span>
              {item.href === "/messages" && unreadMsgs > 0 && <Badge>{unreadMsgs}</Badge>}
            </Button>
          );
        })}
      </nav>

      <Separator className="mt-4" />
      <div className="mt-4 flex flex-col gap-1">
        <div className="flex items-center justify-between rounded-xl px-3 py-2">
          <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <Icon.Moon className="h-4 w-4" /> {t("nav.darkMode")}
          </span>
          <ThemeToggle />
        </div>
        <div className="flex items-center justify-between rounded-xl px-3 py-1">
          <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <Icon.Globe className="h-4 w-4" /> {t("lang.title")}
          </span>
          <LanguageSwitcher align="start" />
        </div>
        <Link href="/account" className="flex items-center gap-3 rounded-xl bg-muted px-2.5 py-2.5 transition hover:bg-muted">
          <Avatar name={state?.name || ""} src={state?.avatar} size={36} />
          <div className="min-w-0 flex-1">
            <p translate="no" className="notranslate truncate text-[13px] font-semibold text-foreground">{state?.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{state?.tier || state?.email}</p>
          </div>
        </Link>
        <Button
          variant="ghost"
          onClick={() => {
            actions.logout();
            router.replace("/login");
          }}
          className="justify-start gap-2 px-3 text-muted-foreground"
        >
          <Icon.Logout data-icon="inline-start" /> {t("nav.signOut")}
        </Button>
      </div>
    </aside>
  );
}

// How long the loading skeleton shows when a page opens. Long enough to read as
// "fetching", short enough not to feel slow.
const LOADING_MS = 450;

// Placeholder shapes shown while a page "loads", roughly matching most
// screens: a hero card, two tiles, then a list.
function PageSkeleton() {
  const bar = "page-skeleton-bar rounded-xl";
  return (
    <div className="page-skeleton flex flex-col gap-4 px-5 pt-2 pb-8" aria-busy="true">
      <div className={`${bar} h-44 rounded-[28px]`} />
      <div className="grid grid-cols-2 gap-3">
        <div className={`${bar} h-24 rounded-2xl`} />
        <div className={`${bar} h-24 rounded-2xl`} />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className={`${bar} size-10`} />
          <div className="flex flex-1 flex-col gap-2">
            <div className={`${bar} h-3 w-1/2`} />
            <div className={`${bar} h-3 w-1/3`} />
          </div>
          <div className={`${bar} h-4 w-16`} />
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

// Whenever a page opens, its header and the bottom tab bar appear straight
// away while the content area shows a skeleton for a moment, then the content
// slides in — so moving between screens reads as information being fetched.
// (Styles: .page-loading / .page-reveal in globals.css.)
function PageReveal({ children }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), LOADING_MS);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className={`flex flex-1 flex-col ${ready ? "page-reveal" : "page-loading"}`}>
      {children}
      {!ready && <PageSkeleton />}
    </div>
  );
}

// Responsive app shell: single mobile column, sidebar + content on desktop.
// `wide` lets a screen (the dashboard) use a two-column desktop layout.
export function Shell({ children, statusDark = false, bg = "bg-muted", sidebar = true, wide = false }) {
  return (
    <div className="min-h-dvh w-full bg-muted">
      <div className="flex w-full">
        {sidebar && <Sidebar />}
        <div
          className={`relative mx-auto flex min-h-dvh w-full max-w-[500px] flex-col ${bg} lg:mx-0 lg:max-w-none lg:flex-1`}
        >
          <div
            className={`flex w-full flex-1 flex-col pt-[max(8px,env(safe-area-inset-top))] lg:mx-auto lg:w-full lg:pt-6 ${
              wide ? "lg:max-w-5xl lg:px-4" : "lg:max-w-2xl"
            }`}
          >
            <PageReveal>{children}</PageReveal>
          </div>
        </div>
      </div>
    </div>
  );
}

export { StatusBar };
