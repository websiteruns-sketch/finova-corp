"use client";

import { useState } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Icon } from "@/components/icons";
import { CopyButton } from "@/components/CopyButton";
import { useBank } from "@/lib/store";
import { formatMoney, groupCard, maskNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction as CardHeaderAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import Link from "next/link";
import { t } from "@/lib/i18n";

export default function CardsPage() {
  const { state, actions } = useBank();
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState({});
  const [revealed, setRevealed] = useState({});

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  const cards = state.cards;

  if (cards.length === 0) {
    return (
      <Shell>
        <PageHeader title={t("action.cards")} subtitle={t("cards.virtual")} />
        <main className="no-scrollbar flex flex-1 flex-col justify-center px-5 pb-28">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon.Card />
              </EmptyMedia>
              <EmptyTitle>{t("cards.none")}</EmptyTitle>
              <EmptyDescription>
                {t("cards.noneBody")}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button render={<Link href="/messages" />} nativeButton={false}>
                {t("cards.messageSupport")}
              </Button>
            </EmptyContent>
          </Empty>
        </main>
        <BottomNav />
      </Shell>
    );
  }

  const card = cards[Math.min(activeIdx, cards.length - 1)] || cards[0];

  return (
    <Shell>
      <PageHeader
        title={t("action.cards")}
        subtitle={cards.length === 1 ? t("cards.countOne") : t("cards.countMany", { n: cards.length })}
        right={
          <Button render={<Link href="/messages" />} nativeButton={false} variant="outline" size="icon-lg" aria-label={t("cards.request")} className="size-10 rounded-full">
            <Icon.Plus />
          </Button>
        }
      />
      <main className="no-scrollbar flex-1 overflow-y-auto pb-28">
        {/* card carousel */}
        <div className="no-scrollbar snap-x-mandatory flex gap-4 overflow-x-auto px-5 py-2">
          {cards.map((c, i) => (
            <div key={c.id} className="snap-center w-[86%] max-w-[400px] shrink-0" onClick={() => setActiveIdx(i)}>
              <VirtualCard
                card={c}
                flipped={flipped[c.id]}
                revealed={revealed[c.id]}
                onFlip={() => setFlipped((f) => ({ ...f, [c.id]: !f[c.id] }))}
              />
            </div>
          ))}
        </div>

        {/* dots */}
        <div className="mt-1 flex justify-center gap-1.5">
          {cards.map((c, i) => (
            <span
              key={c.id}
              className={`h-1.5 rounded-full transition-all ${
                i === activeIdx ? "w-5 bg-primary" : "w-1.5 bg-primary/20"
              }`}
            />
          ))}
        </div>

        {/* controls */}
        <section className="mt-5 px-5">
          <div className="grid grid-cols-4 gap-2">
            <CardAction
              icon={card.frozen ? Icon.Lock : Icon.Snowflake}
              label={card.frozen ? t("cards.unfreeze") : t("cards.freeze")}
              active={card.frozen}
              onClick={() => actions.toggleFreezeCard(card.id)}
            />
            <CardAction
              icon={revealed[card.id] ? Icon.EyeOff : Icon.Eye}
              label={revealed[card.id] ? t("cards.hide") : t("cards.details")}
              onClick={() => setRevealed((r) => ({ ...r, [card.id]: !r[card.id] }))}
            />
            <CardAction
              icon={Icon.Copy}
              label={t("cards.flip")}
              onClick={() => setFlipped((f) => ({ ...f, [card.id]: !f[card.id] }))}
            />
            <CardAction icon={Icon.Settings} label={t("cards.manage")} />
          </div>
        </section>

        {/* card details */}
        <section className="mt-5 flex flex-col gap-4 px-5">
          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">{card.label}</CardTitle>
              <CardDescription className="capitalize">{card.network} · {t("cards.virtualWord")} · {card.currency}</CardDescription>
              <CardHeaderAction>
                <Badge variant={card.frozen ? "outline" : "secondary"}>
                  {card.frozen ? <Icon.Snowflake data-icon="inline-start" /> : null}
                  {card.frozen ? t("cards.frozen") : t("cards.active")}
                </Badge>
              </CardHeaderAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <DetailLine label={t("cards.number")} value={revealed[card.id] ? groupCard(card.number) : maskNumber(card.number)} copy={card.number} />
              <div className="grid grid-cols-2 gap-2">
                <DetailLine label={t("cards.expiry")} value={card.exp} />
                <DetailLine label={t("cards.cvv")} value={revealed[card.id] ? card.cvv : "•••"} copy={card.cvv} />
              </div>
            </CardContent>
          </Card>

          {/* spending */}
          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">{t("cards.monthlySpend")}</CardTitle>
              <CardDescription>
                {t("cards.remaining", { amount: formatMoney(Math.max(0, card.limit - card.spent), card.currency) })}
              </CardDescription>
              <CardHeaderAction className="tabular text-sm font-semibold">
                {formatMoney(card.spent, card.currency)}{" "}
                <span className="text-muted-foreground">/ {formatMoney(card.limit, card.currency)}</span>
              </CardHeaderAction>
            </CardHeader>
            <CardContent>
              <Progress value={Math.min(100, (card.spent / card.limit) * 100)} aria-label={t("cards.monthlySpend")} />
            </CardContent>
          </Card>
        </section>
      </main>
      <BottomNav />
    </Shell>
  );
}

function VirtualCard({ card, flipped, revealed, onFlip }) {
  return (
    <div className="perspective-[1400px]">
      <div
        className={`relative aspect-[1.586] w-full transition-transform duration-500 transform-3d ${
          flipped ? "transform-[rotateY(180deg)]" : ""
        }`}
      >
        {/* front */}
        <div
          className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl bg-linear-to-br ${card.gradient} p-5 text-white shadow-hero backface-hidden`}
        >
          <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-white/70">Finova Corp</p>
              <p className="text-sm font-semibold">{card.label}</p>
            </div>
            {card.frozen && (
              <Badge className="bg-white/15 text-white">
                <Icon.Snowflake data-icon="inline-start" /> {t("cards.frozen")}
              </Badge>
            )}
          </div>
          {/* chip */}
          <div className="mt-2 h-8 w-11 rounded-md bg-linear-to-br from-yellow-200 to-yellow-400/80 shadow-inner" />
          <div>
            <p className="tabular text-lg font-semibold tracking-[0.15em]">
              {revealed ? groupCard(card.number) : maskNumber(card.number)}
            </p>
            <div className="mt-2 flex items-end justify-between">
              <div>
                <p className="text-[9px] uppercase text-white/60">{t("cards.holder")}</p>
                <p translate="no" className="notranslate text-sm font-semibold">{card.holder}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase text-white/60">{t("cards.expires")}</p>
                <p className="text-sm font-semibold">{card.exp}</p>
              </div>
              <NetworkMark network={card.network} />
            </div>
          </div>
        </div>

        {/* back */}
        <div
          className={`absolute inset-0 flex flex-col overflow-hidden rounded-3xl bg-linear-to-br ${card.gradient} text-white shadow-hero backface-hidden transform-[rotateY(180deg)]`}
        >
          <div className="mt-5 h-10 w-full bg-black/70" />
          <div className="px-5 pt-4">
            <div className="flex items-center justify-end">
              <div className="rounded bg-white px-3 py-1.5">
                <span className="tabular text-sm font-semibold text-ink">
                  {revealed ? card.cvv : "•••"}
                </span>
              </div>
            </div>
            <p className="mt-1 text-right text-[10px] text-white/60">{t("cards.cvv")}</p>
            <p className="mt-6 text-[10px] leading-relaxed text-white/70">
              {t("cards.backText")}
            </p>
          </div>
          <Button
            onClick={onFlip}
            variant="ghost"
            className="mx-5 mt-auto mb-4 bg-white/15 text-white hover:bg-white/25 hover:text-white"
          >
            {t("cards.flipBack")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function NetworkMark({ network }) {
  if (network === "mastercard") {
    return (
      <div className="flex items-center">
        <span className="h-6 w-6 rounded-full bg-red-500/90" />
        <span className="-ml-3 h-6 w-6 rounded-full bg-amber-400/90 mix-blend-screen" />
      </div>
    );
  }
  return <span className="text-lg font-semibold italic tracking-tight">VISA</span>;
}

function CardAction({ icon: I, label, onClick, active }) {
  return (
    <Button
      onClick={onClick}
      variant="outline"
      aria-pressed={active || undefined}
      className="h-auto flex-col gap-1.5 rounded-2xl bg-card py-3 text-xs aria-pressed:border-primary"
    >
      <span className={`grid size-10 place-items-center rounded-full ${active ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
        <I className="size-5" />
      </span>
      {label}
    </Button>
  );
}

function DetailLine({ label, value, copy }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2">
      <div className="flex flex-col">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <span className="tabular text-sm font-semibold">{value}</span>
      </div>
      {copy && <CopyButton value={copy} compact />}
    </div>
  );
}
