"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Avatar } from "@/components/Brand";
import { Icon } from "@/components/icons";
import { CopyButton } from "@/components/CopyButton";
import { useBank } from "@/lib/store";
import { USER, BRAND } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { AccountPicker } from "@/components/AccountPicker";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { t } from "@/lib/i18n";

export default function AccountPage() {
  const { state, actions } = useBank();
  const router = useRouter();
  const [accId, setAccId] = useState(null);

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  const acc = state.accounts.find((a) => a.id === accId) || state.accounts[0];

  return (
    <Shell>
      <PageHeader title={t("action.accountInfo")} subtitle={BRAND.name} />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-28">
        {/* profile */}
        <Card className="rounded-[28px] bg-linear-to-br from-brand-600 to-brand-800 text-white shadow-hero ring-0">
          <CardContent className="flex items-center gap-4">
            <Avatar name={state.name} src={state.avatar} size={56} />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <p translate="no" className="notranslate text-lg font-semibold">{state.name}</p>
              <p className="max-w-full truncate text-sm text-white/80">{state.email}</p>
              <Badge className="bg-white/15 text-white">{state.tier || t("acct.personal")}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* account switcher */}
        <AccountPicker accounts={state.accounts} value={acc.id} onChange={setAccId} className="mt-4" />

        {/* account details */}
        <Card className="mt-5">
          <CardHeader>
            <CardTitle className="font-semibold">{t("acct.details")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col">
            {[
              [t("acct.name"), acc.label],
              [t("acct.type"), acc.type],
              [t("acct.currency"), acc.currency],
              [t("acct.number"), acc.number, true],
              acc.routing && [t("acct.routing"), acc.routing, true],
              acc.iban && [t("acct.iban"), acc.iban, true],
              acc.sortCode && [t("acct.sortCode"), acc.sortCode, true],
              acc.apy && [t("acct.apy"), acc.apy],
              [t("acct.swift"), BRAND.swift, true],
            ]
              .filter(Boolean)
              .map(([label, value, copy], i) => (
                <div key={label}>
                  {i > 0 && <Separator />}
                  <Row label={label} value={value} copy={copy} />
                </div>
              ))}
          </CardContent>
        </Card>

        {/* documents & settings */}
        <h2 className="mt-5 mb-2 text-[15px] font-semibold">{t("acct.docs")}</h2>
        <ItemGroup className="gap-0 overflow-hidden rounded-xl border bg-card">
          {[
            [Icon.Chat, t("nav.messages"), t("acct.messagesSub"), "/messages"],
            [Icon.Doc, t("action.statements"), t("acct.statementsSub"), "/statements"],
            [Icon.Shield, t("acct.security"), t("acct.securitySub"), "/security"],
            [Icon.Bell, t("acct.notifications"), t("acct.notificationsSub"), "/notifications"],
            [Icon.User, t("acct.personalDetails"), t("acct.personalSub"), "/personal"],
          ].map(([I, label, sub, href], i) => (
            <div key={href}>
              {i > 0 && <ItemSeparator className="my-0" />}
              <Item render={<Link href={href} />} className="rounded-none">
                <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
                  <I className="size-5" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{label}</ItemTitle>
                  <ItemDescription className="text-xs">{sub}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Icon.ChevronRight className="size-5 text-muted-foreground" />
                </ItemActions>
              </Item>
            </div>
          ))}
          <ItemSeparator className="my-0" />
          <Item className="rounded-none">
            <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
              <Icon.Globe className="size-5" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{t("lang.title")}</ItemTitle>
              <ItemDescription className="text-xs">{t("acct.languageSub")}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <LanguageSwitcher />
            </ItemActions>
          </Item>
        </ItemGroup>

        {/* sign out */}
        <Button
          variant="destructive"
          size="lg"
          onClick={() => {
            actions.logout();
            router.replace("/login");
          }}
          className="mt-5 h-11 w-full"
        >
          <Icon.Logout data-icon="inline-start" /> {t("nav.signOut")}
        </Button>
        <p className="mt-4 text-center text-[11px] text-muted-foreground">{BRAND.name} · {t("auth.memberFdic")}</p>
      </main>
      <BottomNav />
    </Shell>
  );
}

function Row({ label, value, copy }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={`truncate text-sm font-medium ${copy ? "tabular" : ""}`}>{value}</span>
      </div>
      {copy && <CopyButton value={value} compact />}
    </div>
  );
}
