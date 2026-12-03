"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { useBank } from "@/lib/store";
import { isAdminEmailClient } from "@/lib/adminAuth";
import { AuthSplit } from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { VerifyEmailNotice } from "@/components/VerifyEmailNotice";
import { t } from "@/lib/i18n";

const steps = () => [
  { title: t("auth.step1Title"), body: t("auth.step1Body") },
  { title: t("auth.step2Title"), body: t("auth.step2Body") },
  { title: t("auth.step3Title"), body: t("auth.step3Body") },
];

export default function LoginPage() {
  const router = useRouter();
  const { actions } = useBank();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [unverified, setUnverified] = useState(""); // email that still needs verifying
  const [linkProblem, setLinkProblem] = useState(""); // set when /auth/confirm bounced back

  // /auth/confirm sends people here when a link is expired, used or malformed.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("verify");
    if (v === "expired") setLinkProblem(t("login.linkExpired"));
    else if (v === "invalid") setLinkProblem(t("login.linkInvalid"));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setUnverified("");
    setBusy(true);
    const res = await actions.login(email, password);
    if (!res.ok) {
      if (/not confirmed|not verified/i.test(res.error || "")) setUnverified(email.trim().toLowerCase());
      else setError(res.error || t("login.unable"));
      setBusy(false);
      return;
    }
    try {
      sessionStorage.setItem("mw_unlocked", "1");
    } catch (err) {}
    router.replace(isAdminEmailClient(email) ? "/admin" : "/dashboard");
  };

  return (
    <AuthSplit
      title={t("login.heroTitle")}
      subtitle={t("login.heroSub")}
      steps={steps()}
    >
      <h2 className="text-[32px] font-semibold tracking-[-0.03em] text-foreground">{t("login.title")}<span className="font-serif italic text-accent-600">.</span></h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("login.newTo")}{" "}
        <Link href="/signup" className="font-semibold text-primary">
          {t("login.open")}
        </Link>
      </p>

      {linkProblem && !unverified && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{linkProblem}</AlertDescription>
        </Alert>
      )}
      {unverified && (
        <div className="mt-6">
          <VerifyEmailNotice email={unverified} startCooldown={false} compact />
        </div>
      )}

      <form onSubmit={submit} className="mt-8">
        <FieldGroup>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="email">{t("login.email")}</FieldLabel>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              autoComplete="email"
              required
              aria-invalid={!!error || undefined}
              className="h-11"
            />
          </Field>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="password">{t("login.password")}</FieldLabel>
            <InputGroup className="h-11">
              <InputGroupInput
                id="password"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                aria-invalid={!!error || undefined}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" onClick={() => setShow((v) => !v)} aria-label={show ? t("login.hidePw") : t("login.showPw")}>
                  {show ? <Icon.EyeOff /> : <Icon.Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {error && <FieldError>{error}</FieldError>}
          </Field>
          <Button type="submit" size="lg" disabled={busy} className="h-11 w-full">
            {busy ? <Spinner data-icon="inline-start" /> : null}
            {busy ? t("login.signingIn") : t("login.title")}
            {!busy && <Icon.ArrowRight data-icon="inline-end" />}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Icon.Lock className="h-3.5 w-3.5" /> {t("login.privacy")}
      </p>
    </AuthSplit>
  );
}
