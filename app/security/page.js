"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { PinPad } from "@/components/PinPad";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useBank } from "@/lib/store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/i18n";

export default function SecurityPage() {
  const { state, actions } = useBank();
  const [changing, setChanging] = useState(false);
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
        <Item
          render={<button type="button" onClick={() => setChanging(true)} />}
          variant="outline"
          className="w-full bg-card text-left"
        >
          <ItemMedia className="size-11 rounded-full bg-accent text-accent-foreground">
            <Icon.Lock className="size-5" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{t("sec.changePin")}</ItemTitle>
            <ItemDescription className="text-xs">{t("sec.changePinSub")}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Icon.ChevronRight className="size-5 text-muted-foreground" />
          </ItemActions>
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

      {changing && (
        <ChangePinFlow
          verify={actions.verifyPin}
          onSave={(pin) => actions.changePin(pin)}
          onClose={() => setChanging(false)}
        />
      )}
    </Shell>
  );
}

function ChangePinFlow({ verify, onSave, onClose }) {
  const [stage, setStage] = useState("current"); // current | new | confirm | done
  const [newPin, setNewPin] = useState("");
  const [error, setError] = useState("");
  const [signal, setSignal] = useState(0);

  const bump = (msg) => {
    setError(msg);
    setSignal((n) => n + 1);
  };

  const handle = (pin) => {
    if (stage === "current") {
      if (verify(pin)) {
        setError("");
        setStage("new");
      } else bump(t("sec.wrongPin"));
    } else if (stage === "new") {
      setNewPin(pin);
      setError("");
      setStage("confirm");
    } else if (stage === "confirm") {
      if (pin === newPin) {
        onSave(pin);
        setStage("done");
      } else bump(t("sec.noMatch"));
    }
  };

  const copy = {
    current: { title: t("sec.enterCurrent"), sub: t("sec.verify") },
    new: { title: t("sec.createNew"), sub: t("sec.choose") },
    confirm: { title: t("sec.confirmNew"), sub: t("sec.reenter") },
  };

  return (
    <div className="absolute inset-0 z-50 flex animate-fade-in flex-col bg-background">
      <PageHeaderLite title={t("sec.changePin")} onClose={onClose} />
      <div className="flex flex-1 flex-col items-center px-6 pt-6">
        {stage === "done" ? (
          <div className="flex flex-1 flex-col items-center justify-center">
            <span className="grid size-20 animate-check-pop place-items-center rounded-full bg-primary text-primary-foreground shadow-hero">
              <Icon.Check className="size-10" strokeWidth={3} />
            </span>
            <p className="mt-5 text-xl font-semibold tracking-tight">{t("sec.updated")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("sec.useNew")}</p>
            <Button size="lg" onClick={onClose} className="mt-8 h-12 w-full max-w-[280px] rounded-xl">
              {t("common.done")}
            </Button>
          </div>
        ) : (
          <>
            <span className="grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
              <Icon.Lock className="size-8" />
            </span>
            <p className="mt-4 text-lg font-semibold">{copy[stage].title}</p>
            <p className="text-sm text-muted-foreground">{copy[stage].sub}</p>
            <div className="mt-8 w-full">
              <PinPad key={stage} onComplete={handle} error={error} errorSignal={signal} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PageHeaderLite({ title, onClose }) {
  return (
    <header className="flex items-center gap-3 px-5 py-3">
      <Button variant="outline" size="icon-lg" onClick={onClose} aria-label={t("common.close")} className="size-10 rounded-full">
        <Icon.ArrowLeft />
      </Button>
      <h1 className="text-[17px] font-semibold">{title}</h1>
    </header>
  );
}
