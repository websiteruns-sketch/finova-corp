"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo, Avatar } from "./Brand";
import { Icon } from "./icons";
import { useBank, useUnreadCount, useUnreadMessages } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { t } from "@/lib/i18n";
import { startRouteProgress } from "./RouteProgress";
import { LanguageSwitcher } from "./LanguageSwitcher";

function greetingFor(h) {
  if (h < 12) return t("dash.greetingMorning");
  if (h < 18) return t("dash.greetingAfternoon");
  return t("dash.greetingEvening");
}

function IconLink({ href, label, count, children }) {
  return (
    <Button
      render={<Link href={href} />}
      nativeButton={false}
      variant="outline"
      size="icon-lg"
      aria-label={label}
      className="relative size-10 rounded-full"
    >
      {children}
      {count > 0 && (
        <Badge className="absolute -top-1 -right-1 h-[18px] min-w-[18px] px-1 tabular">{count}</Badge>
      )}
    </Button>
  );
}

// Sun/moon button. The app is light unless the member switches to dark here
// (the choice is remembered on this device).
function ThemeButton() {
  const { theme, toggleTheme, mounted } = useTheme();
  const dark = mounted && theme === "dark";
  return (
    <Button
      variant="outline"
      size="icon-lg"
      onClick={toggleTheme}
      aria-label={dark ? t("header.toLight") : t("header.toDark")}
      title={dark ? t("header.lightMode") : t("header.darkMode")}
      className="size-10 rounded-full"
    >
      {dark ? <Icon.Sun /> : <Icon.Moon />}
    </Button>
  );
}

// Dashboard top bar: greeting · messages · bell · avatar
export function DashboardHeader() {
  const { state } = useBank();
  const unread = useUnreadCount();
  const unreadMsgs = useUnreadMessages();
  const first = (state?.name || "").split(" ")[0];
  return (
    <header className="flex items-center justify-between gap-3 px-5 pb-2 pt-3">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/account" className="shrink-0 lg:hidden">
          <Avatar name={state?.name || ""} src={state?.avatar} size={40} className="ring-2 ring-accent-400/70 ring-offset-2 ring-offset-surface-muted" />
        </Link>
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted-foreground" suppressHydrationWarning>
            {greetingFor(new Date().getHours())}
          </p>
          <p className="truncate text-[19px] font-semibold tracking-[-0.02em] text-foreground lg:text-[26px]">
            <span translate="no" className="notranslate">{first}</span>
            <span className="font-serif italic text-accent-600 dark:text-accent-400">.</span>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitcher compact />
        <ThemeButton />
        <IconLink href="/messages" label={t("nav.messages")} count={unreadMsgs}>
          <Icon.Chat />
        </IconLink>
        <IconLink href="/notifications" label={t("nav.notifications")} count={unread}>
          <Icon.Bell />
        </IconLink>
      </div>
    </header>
  );
}

// Sub-page header with back navigation.
export function PageHeader({ title, subtitle, right = null, dark = false }) {
  const router = useRouter();
  const color = dark ? "text-white" : "text-foreground";
  return (
    <header className={`flex items-center gap-3 px-5 py-3 ${color}`}>
      <Button
        onClick={() => {
          startRouteProgress();
          router.back();
        }}
        aria-label={t("common.back")}
        variant={dark ? "ghost" : "outline"}
        size="icon-lg"
        className={`size-10 rounded-full ${dark ? "bg-white/15 text-white hover:bg-white/25 hover:text-white" : ""}`}
      >
        <Icon.ArrowLeft />
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[18px] font-semibold leading-tight tracking-[-0.02em]">{title}</h1>
        {subtitle && (
          <p className={`truncate text-xs ${dark ? "text-white/70" : "text-muted-foreground"}`}>
            {subtitle}
          </p>
        )}
      </div>
      {right}
    </header>
  );
}
