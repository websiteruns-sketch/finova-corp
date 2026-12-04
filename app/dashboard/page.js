"use client";

import Link from "next/link";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { DashboardHeader } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { BalanceCarousel } from "@/components/BalanceCarousel";
import { KycBanner, isVerified } from "@/components/KycStatus";
import { TransactionRow } from "@/components/TransactionRow";
import { TxDetailSheet } from "@/components/TxDetailSheet";
import { Icon } from "@/components/icons";
import { useBank, useActiveAccount } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

const actions = [
  { href: "/send", key: "action.send", subKey: "action.sendSub", icon: Icon.Send, primary: true },
  { href: "/receive", key: "action.receive", subKey: "action.receiveSub", icon: Icon.Receive },
  { href: "/cards", key: "action.cards", subKey: "action.cardsSub", icon: Icon.Card },
  { href: "/statements", key: "action.statements", subKey: "action.statementsSub", icon: Icon.Doc },
];

export default function Dashboard() {
  const { state } = useBank();
  const active = useActiveAccount();
  const [detail, setDetail] = useState(null);

  if (!state) {
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );
  }

  const accountTx = state.transactions.filter((t) => t.accountId === active?.id);
  const recent = accountTx.slice(0, 6);
  const moneyIn = accountTx.filter((t) => t.dir === "credit").reduce((n, t) => n + t.amount, 0);
  const moneyOut = accountTx.filter((t) => t.dir === "debit").reduce((n, t) => n + t.amount, 0);
  const cur = active?.currency || "USD";

  const verified = isVerified(state);

  return (
    <Shell wide>
      <DashboardHeader />
      <main className="no-scrollbar flex-1 overflow-y-auto pb-28 lg:pb-12">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
          {/* Left column */}
          <div className="min-w-0">
            <KycBanner />
            <div className="mt-2">
              <BalanceCarousel />
            </div>

            {/* Quick actions — 2 × 2 */}
            <div className="mt-6 grid grid-cols-2 gap-3 px-4">
              {actions.map((a) => {
                const I = a.icon;
                const locked = !verified && (a.href === "/send" || a.href === "/receive");
                return (
                  <Button
                    key={a.href}
                    render={locked ? <Link href="/application" /> : <Link href={a.href} />}
                    nativeButton={false}
                    variant={a.primary ? "default" : "outline"}
                    aria-disabled={locked || undefined}
                    className={`h-auto min-h-[112px] flex-col items-start justify-between gap-3 rounded-2xl p-4 text-left whitespace-normal shadow-sm ${
                      a.primary ? "" : "bg-card"
                    } ${locked ? "opacity-70" : ""}`}
                    title={locked ? "Complete verification to unlock" : undefined}
                  >
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-[22px] ${
                        a.primary ? "bg-white/15" : "bg-accent text-accent-foreground"
                      }`}
                    >
                      <I />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex items-center gap-1.5 text-[15px] leading-tight font-semibold">
                        {t(a.key)}
                        {locked && <Icon.Lock className="size-3.5 opacity-70" />}
                      </span>
                      <span className={`text-xs leading-snug ${a.primary ? "text-primary-foreground/75" : "text-muted-foreground"}`}>
                        {locked ? "Verify to unlock" : t(a.subKey)}
                      </span>
                    </span>
                  </Button>
                );
              })}
            </div>

            {/* In / out summary */}
            <div className="mt-6 grid grid-cols-2 gap-3 px-4">
              <Card size="sm">
                <CardHeader>
                  <CardDescription>{t("history.moneyIn")}</CardDescription>
                  <CardTitle className="tabular text-lg font-semibold">
                    {formatMoney(moneyIn, cur, { hide: state.prefs.hideBalance })}
                  </CardTitle>
                  <CardAction>
                    <Badge variant="secondary">
                      <Icon.Receive data-icon="inline-start" />
                      {t("dash.in")}
                    </Badge>
                  </CardAction>
                </CardHeader>
              </Card>
              <Card size="sm">
                <CardHeader>
                  <CardDescription>{t("history.moneyOut")}</CardDescription>
                  <CardTitle className="tabular text-lg font-semibold">
                    {formatMoney(moneyOut, cur, { hide: state.prefs.hideBalance })}
                  </CardTitle>
                  <CardAction>
                    <Badge variant="outline">
                      <Icon.Send data-icon="inline-start" />
                      {t("dash.out")}
                    </Badge>
                  </CardAction>
                </CardHeader>
              </Card>
            </div>

            {/* Recent activity */}
            <Card className="mx-4 mt-6">
              <CardHeader>
                <CardTitle className="font-semibold">{t("dash.recent")}</CardTitle>
                <CardDescription>{active?.label}</CardDescription>
                <CardAction>
                  <Button render={<Link href="/history" />} nativeButton={false} variant="secondary" size="sm">
                    {t("dash.seeAll")}
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col">
                {recent.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">{t("dash.noTransactions")}</p>
                )}
                {recent.map((tx, i) => (
                  <div key={tx.id}>
                    {i > 0 && <Separator />}
                    <TransactionRow tx={tx} onClick={() => setDetail(tx)} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right column (stacks below on mobile) */}
          <aside className="mt-6 flex flex-col gap-4 px-4 lg:mt-12 lg:px-0 lg:pr-4">
            <AdvisorCard />
            <Card>
              <CardHeader>
                <CardDescription className="flex items-center gap-2">
                  <Icon.Shield className="size-4 text-primary" />
                  Finova Shield™
                </CardDescription>
                <CardTitle className="font-semibold leading-snug">
                  {t("dash.shieldBody")}
                </CardTitle>
              </CardHeader>
              <CardFooter>
                <Button render={<Link href="/security" />} nativeButton={false} variant="link" className="px-0">
                  {t("dash.securitySettings")}
                  <Icon.ChevronRight data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          </aside>
        </div>
      </main>

      <BottomNav />

      <TxDetailSheet tx={detail} onClose={() => setDetail(null)} />
    </Shell>
  );
}

function AdvisorCard() {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{t("dash.yourAdvisor")}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-3">
        <Avatar size="lg">
          <AvatarImage src="/people/advisor-1.jpg" alt="Karen Bishop" />
          <AvatarFallback>KB</AvatarFallback>
          <AvatarBadge />
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-semibold">Karen Bishop</p>
          <p className="text-xs text-muted-foreground">{t("dash.advisorRole")}</p>
        </div>
        <Badge variant="secondary">{t("common.available")}</Badge>
      </CardContent>
      <CardFooter>
        <Button render={<Link href="/messages" />} nativeButton={false} className="w-full">
          <Icon.Chat data-icon="inline-start" />
          {t("dash.messageAdvisor", { name: "Karen" })}
        </Button>
      </CardFooter>
    </Card>
  );
}
