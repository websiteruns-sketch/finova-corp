"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  BellRing,
  CreditCard,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  MessageCircle,
  PartyPopper,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useBank } from "@/lib/store";
import { BRAND } from "@/lib/data";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { LogoStacked } from "@/components/Brand";
import { CopyButton } from "@/components/CopyButton";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";

// Welcome walkthrough for a newly approved self-service member, shown once
// before their first visit to the dashboard. Members created by support never
// see it (their profile starts as onboarded).

const SLIDES = ["welcome", "personalise", "fund", "secure", "tour"];

export function Onboarding() {
  const { state, actions } = useBank();
  const [i, setI] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;
  const firstName = (state?.name || "").split(" ")[0];
  const primary = state?.accounts?.find((a) => a.primary) || state?.accounts?.[0];

  const finish = async () => {
    setFinishing(true);
    await actions.completeOnboarding();
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-muted/40">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pt-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5" aria-label={t("onb.progress", { n: i + 1, total: SLIDES.length })}>
            {SLIDES.map((s, n) => (
              <span key={s} className={`h-1.5 rounded-full transition-all ${n <= i ? "w-6 bg-primary" : "w-1.5 bg-foreground/15"}`} />
            ))}
          </div>
          {!last && (
            <Button variant="ghost" size="sm" onClick={finish} disabled={finishing}>
              {t("onb.skip")}
            </Button>
          )}
        </div>

        <div key={slide} className="flex flex-1 animate-slide-up flex-col pt-8">
          {slide === "welcome" && (
            <>
              <Hero icon={PartyPopper} title={t("onb.welcomeTitle", { name: firstName })} body={t("onb.welcomeBody", { bank: BRAND.name })} />
              {primary && (
                <Card className="mt-8 rounded-[28px] bg-linear-to-br from-brand-600 to-brand-800 text-white shadow-hero ring-0">
                  <CardContent className="flex flex-col gap-5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-white/75">{primary.label}</span>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">{primary.currency}</span>
                    </div>
                    <p className="tabular text-3xl font-semibold tracking-tight">{formatMoney(primary.balance, primary.currency)}</p>
                    <p className="tabular text-sm tracking-[0.2em] text-white/80">{primary.number}</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {slide === "personalise" && (
            <>
              <Hero icon={Sparkles} title={t("onb.personaliseTitle")} body={t("onb.personaliseBody")} />
              <ItemGroup className="mt-8 gap-0 overflow-hidden rounded-2xl border bg-card">
                <Item>
                  <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
                    <Globe className="size-5" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{t("lang.title")}</ItemTitle>
                    <ItemDescription className="text-xs">{t("acct.languageSub")}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <LanguageSwitcher />
                  </ItemActions>
                </Item>
                <ItemSeparator className="my-0" />
                <ThemeToggle labeled />
                <ItemSeparator className="my-0" />
                <Item render={<label htmlFor="onb-hide" />} className="cursor-pointer">
                  <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
                    <EyeOff className="size-5" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{t("card.hideBalance")}</ItemTitle>
                    <ItemDescription className="text-xs">{t("onb.hideBalanceSub")}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Switch id="onb-hide" checked={!!state?.prefs?.hideBalance} onCheckedChange={actions.toggleHideBalance} />
                  </ItemActions>
                </Item>
              </ItemGroup>
            </>
          )}

          {slide === "fund" && (
            <>
              <Hero icon={ArrowDownToLine} title={t("onb.fundTitle")} body={t("onb.fundBody")} />
              {primary && (
                <Card className="mt-8">
                  <CardContent className="flex flex-col">
                    {[
                      [t("acct.holder"), state.name],
                      [t("acct.number"), primary.number, true],
                      primary.routing && [t("acct.routing"), primary.routing, true],
                      primary.iban && [t("acct.iban"), primary.iban, true],
                      [t("acct.swift"), BRAND.swift, true],
                      [t("acct.bankName"), BRAND.name],
                    ]
                      .filter(Boolean)
                      .map(([label, value, copy], n) => (
                        <div key={label} className={`flex items-center justify-between gap-3 py-2.5 ${n ? "border-t" : ""}`}>
                          <div className="flex min-w-0 flex-col">
                            <span className="text-xs text-muted-foreground">{label}</span>
                            <span className={`truncate text-sm font-medium ${copy ? "tabular" : ""}`}>{value}</span>
                          </div>
                          {copy && <CopyButton value={value} compact />}
                        </div>
                      ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {slide === "secure" && (
            <>
              <Hero icon={ShieldCheck} title={t("onb.secureTitle")} body={t("onb.secureBody")} />
              <ItemGroup className="mt-8 gap-2">
                {[
                  [KeyRound, "onb.secure1", "onb.secure1b"],
                  [BellRing, "onb.secure2", "onb.secure2b"],
                  [MessageCircle, "onb.secure3", "onb.secure3b"],
                ].map(([I, title, body]) => (
                  <Item key={title} variant="outline" className="bg-card">
                    <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
                      <I className="size-5" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>{t(title)}</ItemTitle>
                      <ItemDescription className="text-xs">{t(body)}</ItemDescription>
                    </ItemContent>
                  </Item>
                ))}
              </ItemGroup>
            </>
          )}

          {slide === "tour" && (
            <>
              <div className="flex justify-center">
                <LogoStacked className="h-28 w-auto" />
              </div>
              <Hero title={t("onb.tourTitle")} body={t("onb.tourBody")} />
              <div className="mt-8 grid grid-cols-2 gap-3">
                {[
                  [Send, "action.send", "action.sendSub"],
                  [ArrowDownToLine, "action.receive", "action.receiveSub"],
                  [CreditCard, "action.cards", "action.cardsSub"],
                  [FileText, "action.statements", "action.statementsSub"],
                ].map(([I, title, sub]) => (
                  <Card key={title} size="sm">
                    <CardContent className="flex flex-col gap-3">
                      <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                        <I className="size-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{t(title)}</p>
                        <p className="text-xs text-muted-foreground">{t(sub)}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-2">
          <Button size="lg" className="h-12 w-full rounded-xl" disabled={finishing} onClick={last ? finish : () => setI(i + 1)}>
            {last ? t("onb.finish") : t("app.continue")}
          </Button>
          {i > 0 && (
            <Button variant="ghost" onClick={() => setI(i - 1)}>
              {t("common.back")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Hero({ icon: I, title, body }) {
  return (
    <div className="flex flex-col items-center text-center">
      {I && (
        <span className="grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
          <I className="size-8" />
        </span>
      )}
      <h1 className="mt-5 text-[28px] leading-tight font-semibold tracking-[-0.03em]">{title}</h1>
      <p className="mt-2 max-w-sm text-[15px] text-muted-foreground">{body}</p>
    </div>
  );
}
