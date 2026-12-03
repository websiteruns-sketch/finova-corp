"use client";

import { useMemo, useState } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { TransactionRow } from "@/components/TransactionRow";
import { TxDetailSheet } from "@/components/TxDetailSheet";
import { Icon } from "@/components/icons";
import { useBank } from "@/lib/store";
import { dayLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Separator } from "@/components/ui/separator";

const FILTERS = [
  { id: "all", key: "history.all" },
  { id: "credit", key: "history.moneyIn" },
  { id: "debit", key: "history.moneyOut" },
];

export default function HistoryPage() {
  const { state } = useBank();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [accFilter, setAccFilter] = useState("all");
  const [detail, setDetail] = useState(null);

  const grouped = useMemo(() => {
    if (!state) return [];
    let txs = [...state.transactions].sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );
    if (filter !== "all") txs = txs.filter((t) => t.dir === filter);
    if (accFilter !== "all") txs = txs.filter((t) => t.accountId === accFilter);
    if (query.trim())
      txs = txs.filter((t) =>
        (t.title + t.category + t.method).toLowerCase().includes(query.toLowerCase())
      );
    const map = new Map();
    for (const t of txs) {
      const key = dayLabel(t.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(t);
    }
    return Array.from(map.entries());
  }, [state, query, filter, accFilter]);

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  return (
    <Shell>
      <PageHeader title={t("nav.transactions")} subtitle={t("history.subtitle")} />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-28">
        {/* search */}
        <InputGroup className="h-10 bg-card">
          <InputGroupAddon>
            <Icon.Search />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("history.search")}
            aria-label={t("history.search")}
          />
        </InputGroup>

        {/* filters */}
        <ToggleGroup
          value={[filter]}
          onValueChange={(v) => v.length && setFilter(v[0])}
          variant="outline"
          size="sm"
          spacing={2}
          className="mt-3"
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem key={f.id} value={f.id}>
              {t(f.key)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {/* account chips */}
        <ToggleGroup
          value={[accFilter]}
          onValueChange={(v) => v.length && setAccFilter(v[0])}
          variant="outline"
          size="sm"
          spacing={2}
          className="no-scrollbar mt-2 flex-nowrap overflow-x-auto"
        >
          <ToggleGroupItem value="all">{t("history.allAccounts")}</ToggleGroupItem>
          {state.accounts.map((a) => (
            <ToggleGroupItem key={a.id} value={a.id}>
              {a.currency}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {/* list */}
        <div className="mt-4 flex flex-col gap-4">
          {grouped.length === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Icon.Search />
                </EmptyMedia>
                <EmptyTitle>{t("history.none")}</EmptyTitle>
                <EmptyDescription>{t("history.tryDifferent")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {grouped.map(([day, txs]) => (
            <section key={day} className="flex flex-col gap-1.5">
              <h2 className="px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{day}</h2>
              <Card size="sm" className="py-1">
                <CardContent className="flex flex-col">
                  {txs.map((tx, i) => (
                    <div key={tx.id}>
                      {i > 0 && <Separator />}
                      <TransactionRow tx={tx} showDate={false} onClick={() => setDetail(tx)} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          ))}
        </div>
      </main>
      <BottomNav />

      <TxDetailSheet tx={detail} onClose={() => setDetail(null)} title={t("history.details")} />
    </Shell>
  );
}
