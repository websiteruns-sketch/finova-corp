"use client";

import { useMemo } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { CategoryIcon } from "@/components/icons";
import { useBank } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { t, tCat } from "@/lib/i18n";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

// Rough FX to USD for a single headline figure (demo only).
const USD_RATES = { USD: 1, EUR: 1.08, GBP: 1.27, CAD: 0.73 };
const toUSD = (amt, cur) => amt * (USD_RATES[cur] || 1);

export default function StatsPage() {
  const { state } = useBank();

  const data = useMemo(() => {
    if (!state) return null;
    const totalUSD = state.accounts.reduce(
      (s, a) => s + toUSD(a.balance, a.currency),
      0
    );
    let incomeUSD = 0;
    let spendUSD = 0;
    const byCat = {};
    for (const t of state.transactions) {
      if (t.status === "rejected") continue; // declined transfers never moved money
      const usd = toUSD(t.amount, t.currency);
      if (t.dir === "credit") incomeUSD += usd;
      else {
        spendUSD += usd;
        byCat[t.category] = (byCat[t.category] || 0) + usd;
      }
    }
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const maxCat = cats.length ? cats[0][1] : 1;
    return { totalUSD, incomeUSD, spendUSD, cats, maxCat };
  }, [state]);

  if (!state || !data)
    return (
      <Shell>
        <div className="flex flex-col gap-4 p-5">
          <Skeleton className="h-40 rounded-[28px]" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </Shell>
    );

  return (
    <Shell>
      <PageHeader title={t("nav.statistics")} subtitle={t("stats.subtitle")} />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-28">
        {/* Net worth + money in/out */}
        <Card className="rounded-[28px] bg-linear-to-br from-brand-600 to-brand-800 text-white shadow-hero ring-0">
          <CardHeader>
            <CardDescription className="text-white/75">{t("stats.total")}</CardDescription>
            <CardTitle className="tabular text-4xl font-semibold tracking-tight">
              {formatMoney(data.totalUSD, "USD")}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-xs text-white/70">{t("history.moneyIn")}</p>
              <p className="tabular text-lg font-semibold">+{formatMoney(data.incomeUSD, "USD")}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-xs text-white/70">{t("history.moneyOut")}</p>
              <p className="tabular text-lg font-semibold">−{formatMoney(data.spendUSD, "USD")}</p>
            </div>
          </CardContent>
        </Card>

        {/* per-currency balances */}
        <h2 className="mt-6 mb-2 text-[15px] font-semibold">{t("stats.byCurrency")}</h2>
        <ItemGroup className="gap-2">
          {state.accounts.map((a) => (
            <Item key={a.id} variant="outline" className="bg-card">
              <ItemMedia className="size-10 rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {a.currency}
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{a.label}</ItemTitle>
                <ItemDescription className="text-xs">{a.type}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <span className="tabular text-sm font-semibold">{formatMoney(a.balance, a.currency)}</span>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>

        {/* spending by category */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="font-semibold">{t("stats.byCategory")}</CardTitle>
            <CardDescription>{t("stats.convertedUsd")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {data.cats.map(([cat, val]) => (
              <Progress key={cat} value={(val / data.maxCat) * 100}>
                <ProgressLabel className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-accent text-accent-foreground">
                    <CategoryIcon category={cat} className="size-3.5" />
                  </span>
                  {tCat(cat)}
                </ProgressLabel>
                <span className="tabular ml-auto text-sm font-semibold">{formatMoney(val, "USD")}</span>
              </Progress>
            ))}
          </CardContent>
        </Card>
      </main>
      <BottomNav />
    </Shell>
  );
}
