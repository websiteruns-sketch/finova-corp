"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "./icons";
import { startRouteProgress } from "./RouteProgress";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

const tabs = [
  { href: "/dashboard", key: "nav.home", icon: Icon.Home },
  { href: "/stats", key: "nav.stats", icon: Icon.Stats },
  { href: "/cards", key: "nav.cards", icon: Icon.Card },
  { href: "/history", key: "nav.history", icon: Icon.History },
];

// Floating light dock with a green "send" action in the middle.
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <nav className="pointer-events-none sticky bottom-0 z-30 mt-auto px-4 pb-[max(14px,env(safe-area-inset-bottom))] lg:hidden">
      <div className="pointer-events-auto mx-auto flex max-w-[420px] items-center justify-between rounded-full border border-border bg-card/95 px-2 py-2 shadow-pop backdrop-blur-sm">
        {tabs.slice(0, 2).map((tab) => (
          <NavItem key={tab.href} tab={tab} active={pathname === tab.href} />
        ))}
        <Button
          onClick={() => {
            startRouteProgress();
            router.push("/send");
          }}
          aria-label={t("nav.sendMoney")}
          size="icon-lg"
          className="size-12 rounded-full shadow-lg shadow-primary/30 [&_svg:not([class*='size-'])]:size-5"
        >
          <Icon.Send />
        </Button>
        {tabs.slice(2).map((tab) => (
          <NavItem key={tab.href} tab={tab} active={pathname === tab.href} />
        ))}
      </div>
    </nav>
  );
}

function NavItem({ tab, active }) {
  const I = tab.icon;
  return (
    <Link
      href={tab.href}
      className={`flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition ${
        active ? "text-primary" : "text-muted-foreground"
      }`}
    >
      <I className={`h-[20px] w-[20px] ${active ? "text-primary" : ""}`} strokeWidth={active ? 2.2 : 1.8} />
      <span>{t(tab.key)}</span>
    </Link>
  );
}
