"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { useBank } from "@/lib/store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { tRich } from "@/lib/trich";
import { t } from "@/lib/i18n";

const COOLDOWN = 60;

// "Check your inbox" panel with a resend button (60 s cooldown, matching the
// server-side throttle). Used after signup and when an unverified member tries
// to sign in.
export function VerifyEmailNotice({ email, startCooldown = true, compact = false }) {
  const { actions } = useBank();
  const [seconds, setSeconds] = useState(startCooldown ? COOLDOWN : 0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const resend = async () => {
    setBusy(true);
    const r = await actions.resendVerification(email);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: t("verify.sentAgain") } : { ok: false, text: r.error });
    setSeconds(COOLDOWN);
  };

  const resendButton = (
    <Button variant="outline" onClick={resend} disabled={busy || seconds > 0 || !email} className={compact ? "" : "h-11 w-full"}>
      {busy && <Spinner data-icon="inline-start" />}
      {seconds > 0 ? t("verify.resendIn", { s: seconds }) : t("verify.resend")}
    </Button>
  );

  if (compact) {
    return (
      <Alert>
        <Icon.Mail />
        <AlertDescription className="flex flex-col gap-3">
          <span>{tRich("verify.verifyFirst", { email: <span className="font-semibold text-foreground">{email}</span> })}</span>
          <div>{resendButton}</div>
          {msg && <span className={msg.ok ? "text-primary" : "text-destructive"}>{msg.text}</span>}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
        <Icon.Mail className="size-8" />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-[28px] font-semibold tracking-[-0.03em]">{t("verify.checkInbox")}</h2>
        <p className="text-muted-foreground">
          {tRich("verify.sentTo", { email: <span className="font-semibold text-foreground">{email}</span> })}
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">{resendButton}</div>
      {msg && <p className={`text-sm ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.text}</p>}
      <p className="text-xs text-muted-foreground">{t("verify.cantFind")}</p>
    </div>
  );
}
