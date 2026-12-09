"use client";

import { useState } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useBank } from "@/lib/store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/i18n";

export default function SecurityPage() {
  const { state } = useBank();
  const [toggles, setToggles] = useState({
    faceId: true,
    txAlerts: true,
    loginAlerts: true,
  });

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
      <PageHeader title={t("acct.security")} subtitle={t("sec.subtitle")} />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">
        <Item variant="outline" className="w-full bg-card">
          <ItemMedia className="size-11 rounded-full bg-accent text-accent-foreground">
            <Icon.Lock className="size-5" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Withdrawal PIN</ItemTitle>
            <ItemDescription className="text-xs">
              Your 4-digit transfer PIN is issued by North Wind support. Contact your advisor if you need it reset.
            </ItemDescription>
          </ItemContent>
        </Item>

        <h2 className="mt-5 mb-2 text-[15px] font-semibold">{t("sec.preferences")}</h2>
        <ItemGroup className="gap-0 overflow-hidden rounded-xl border bg-card">
          {[
            ["faceId", Icon.User, t("sec.faceId"), t("sec.faceIdSub")],
            ["txAlerts", Icon.Bell, t("sec.txAlerts"), t("sec.txAlertsSub")],
            ["loginAlerts", Icon.Shield, t("sec.loginAlerts"), t("sec.loginAlertsSub")],
          ].map(([key, I, label, sub], i) => (
            <div key={key}>
              {i > 0 && <ItemSeparator className="my-0" />}
              <Item render={<label htmlFor={`pref-${key}`} />} className="cursor-pointer rounded-none">
                <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
                  <I className="size-5" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{label}</ItemTitle>
                  <ItemDescription className="text-xs">{sub}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Switch
                    id={`pref-${key}`}
                    checked={toggles[key]}
                    onCheckedChange={(v) => setToggles((prev) => ({ ...prev, [key]: v }))}
                  />
                </ItemActions>
              </Item>
            </div>
          ))}
        </ItemGroup>

        <h2 className="mt-5 mb-2 text-[15px] font-semibold">{t("sec.display")}</h2>
        <div className="overflow-hidden rounded-xl border bg-card">
          <ThemeToggle labeled />
          <ItemSeparator className="my-0" />
          <Item>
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
        </div>

        <Alert className="mt-5">
          <Icon.Shield />
          <AlertTitle>{t("sec.shieldActive")}</AlertTitle>
          <AlertDescription>
            {t("sec.shieldBody")}
          </AlertDescription>
        </Alert>
      </main>
    </Shell>
  );
}
