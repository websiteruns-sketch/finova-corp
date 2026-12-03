"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, FileText, IdCard, ScanFace } from "lucide-react";
import { Icon } from "@/components/icons";
import { useBank } from "@/lib/store";
import { AuthSplit } from "@/components/AuthLayout";
import { VerifyEmailNotice } from "@/components/VerifyEmailNotice";
import { COUNTRY_CODES, countryName } from "@/lib/application";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { getLanguage, LANGUAGES, t } from "@/lib/i18n";
import { useLanguage } from "@/lib/language";

// Phase 1 of opening an account: create a login and verify the email address.
// Phases 2 (details) and 3 (identity documents, PIN, declarations) follow
// inside the app after the first sign-in — see components/application.

const phases = () => [
  { title: t("signup.phase1Title"), body: t("signup.phase1Body") },
  { title: t("signup.phase2Title"), body: t("signup.phase2Body") },
  { title: t("signup.phase3Title"), body: t("signup.phase3Body") },
];

const initialForm = {
  accountType: "individual",
  firstName: "",
  lastName: "",
  companyName: "",
  email: "",
  country: "",
  password: "",
  passwordConfirm: "",
};

export default function SignupPage() {
  const { actions } = useBank();
  const router = useRouter();
  const [f, setF] = useState(initialForm);
  const { locale: language, setLocale: setLanguage } = useLanguage();
  const [show, setShow] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [exists, setExists] = useState(false);
  const lang = getLanguage();

  // Built in the browser only: Node and browsers name and sort some countries
  // differently, which would break hydration.
  const [countries, setCountries] = useState([]);
  useEffect(() => {
    setCountries(COUNTRY_CODES.map((c) => ({ c, n: countryName(c, lang) })).sort((a, b) => a.n.localeCompare(b.n, lang)));
  }, [lang]);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const isCorp = f.accountType === "corporate";
  const mismatch = f.passwordConfirm.length > 0 && f.password !== f.passwordConfirm;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const named = isCorp ? f.companyName.trim() && f.firstName.trim() && f.lastName.trim() : f.firstName.trim() && f.lastName.trim();
    if (!named || !/\S+@\S+\.\S+/.test(f.email) || !f.country) return setError(t("signup.errRequired"));
    if (f.password.length < 8) return setError(t("signup.errPassword8"));
    if (f.password !== f.passwordConfirm) return setError(t("signup.errPasswordMatch"));
    if (!agree) return setError(t("signup.errTerms"));

    setError("");
    setBusy(true);
    const name = isCorp ? f.companyName.trim() : `${f.firstName.trim()} ${f.lastName.trim()}`;
    const res = await actions.signup({
      name,
      email: f.email,
      password: f.password,
      meta: {
        accountType: f.accountType,
        firstName: f.firstName.trim(),
        lastName: f.lastName.trim(),
        companyName: f.companyName.trim(),
        country: f.country,
        language,
      },
    });
    setBusy(false);
    if (!res.ok) {
      setExists(!!res.exists);
      setError(res.error || t("signup.errCreate"));
      return;
    }
    // Auto-login succeeded — redirect to dashboard.
    if (!res.needsVerification) {
      router.push("/dashboard");
      return;
    }
    setSentTo(res.email || f.email);
  };

  if (sentTo) {
    return (
      <AuthSplit title={t("signup.almostTitle")} image="/people/team-highfive.jpg" subtitle={t("signup.almostSub")} steps={phases()}>
        <VerifyEmailNotice email={sentTo} />
        <div className="mt-6 rounded-xl border bg-muted/40 p-4 text-sm">
          <p className="font-semibold">{t("signup.nextTitle")}</p>
          <p className="mt-1 text-muted-foreground">{t("signup.nextBody")}</p>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {t("signup.alreadyVerified")}{" "}
          <Link href="/login" className="font-semibold text-primary">
            {t("signup.signInArrow")}
          </Link>
        </p>
      </AuthSplit>
    );
  }

  return (
    <AuthSplit title={t("signup.heroTitle")} image="/people/team-highfive.jpg" subtitle={t("signup.heroSub")} steps={phases()}>
      <p className="text-xs font-semibold tracking-wider text-primary uppercase">{t("signup.phaseBadge")}</p>
      <h2 className="mt-2 text-[32px] font-semibold tracking-[-0.03em]">
        {t("signup.title")}
        <span className="font-serif text-accent-600 italic">.</span>
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("signup.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-primary">
          {t("signup.signInHere")}
        </Link>
      </p>

      {/* what the full application needs */}
      <div className="mt-6 rounded-xl border bg-muted/40 p-4">
        <p className="text-sm font-semibold">{t("signup.needTitle")}</p>
        <ul className="mt-3 grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-2">
          {[
            [IdCard, isCorp ? "signup.need1Corp" : "signup.need1"],
            [FileText, isCorp ? "signup.need2Corp" : "signup.need2"],
            [ScanFace, "signup.need3"],
            [Clock, "signup.need4"],
          ].map(([I, k]) => (
            <li key={k} className="flex items-start gap-2">
              <I className="mt-0.5 size-4 shrink-0 text-primary" />
              {t(k)}
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={submit} className="mt-8" noValidate>
        <FieldGroup>
          <FieldSet>
            <FieldLegend>{t("signup.accountType")}</FieldLegend>
            <RadioGroup value={f.accountType} onValueChange={(v) => set("accountType", v)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ["individual", Icon.User, t("signup.individual"), t("signup.individualSub")],
                ["corporate", Icon.Building, t("signup.corporate"), t("signup.corporateSub")],
              ].map(([value, I, title, sub]) => (
                <FieldLabel key={value} htmlFor={`type-${value}`}>
                  <Field orientation="horizontal">
                    <I className="size-5 shrink-0 text-muted-foreground" />
                    <FieldContent>
                      <FieldTitle>{title}</FieldTitle>
                      <FieldDescription>{sub}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value={value} id={`type-${value}`} />
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{isCorp ? t("signup.companyInfo") : t("signup.personalInfo")}</FieldLegend>
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {isCorp && (
                <div className="sm:col-span-2">
                  <TextField id="companyName" label={t("signup.companyName")} value={f.companyName} onChange={set} placeholder="Acme Holdings LLC" autoComplete="organization" />
                </div>
              )}
              <TextField
                id="firstName"
                label={isCorp ? t("signup.contactFirst") : t("signup.firstName")}
                value={f.firstName}
                onChange={set}
                autoComplete="given-name"
              />
              <TextField id="lastName" label={isCorp ? t("signup.contactLast") : t("signup.lastName")} value={f.lastName} onChange={set} autoComplete="family-name" />
              <TextField id="email" type="email" label={t("login.email")} value={f.email} onChange={set} placeholder="you@email.com" autoComplete="email" />
              <Field>
                <FieldLabel htmlFor="country">
                  {isCorp ? t("signup.countryCorp") : t("signup.countryPh")}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <NativeSelect id="country" value={f.country} onChange={(e) => set("country", e.target.value)} size="lg" className="w-full">
                  <NativeSelectOption value="" disabled>
                    {t("app.select")}
                  </NativeSelectOption>
                  {countries.map(({ c, n }) => (
                    <NativeSelectOption key={c} value={c}>
                      {n}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="language">{t("signup.language")}</FieldLabel>
                <NativeSelect
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  size="lg"
                  className="notranslate w-full"
                  translate="no"
                >
                  {LANGUAGES.map((l) => (
                    <NativeSelectOption key={l.locale} value={l.locale}>
                      {l.native === l.label ? l.native : `${l.native} — ${l.label}`}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <FieldDescription>{t("signup.languageHint")}</FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t("signup.security")}</FieldLegend>
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="password">
                  {t("signup.createPassword")}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <InputGroup className="h-11">
                  <InputGroupInput
                    id="password"
                    type={show ? "text" : "password"}
                    value={f.password}
                    onChange={(e) => set("password", e.target.value)}
                    placeholder={t("signup.passwordPh8")}
                    autoComplete="new-password"
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton size="icon-xs" onClick={() => setShow((v) => !v)} aria-label={show ? t("login.hidePw") : t("login.showPw")}>
                      {show ? <Icon.EyeOff /> : <Icon.Eye />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </Field>
              <Field data-invalid={mismatch || undefined}>
                <FieldLabel htmlFor="passwordConfirm">
                  {t("signup.confirmPassword")}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="passwordConfirm"
                  type={show ? "text" : "password"}
                  value={f.passwordConfirm}
                  onChange={(e) => set("passwordConfirm", e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={mismatch || undefined}
                  className="h-11"
                />
                {mismatch && <FieldError>{t("signup.errPasswordMatch")}</FieldError>}
              </Field>
            </FieldGroup>
            <FieldDescription>{t("signup.pinLater")}</FieldDescription>
          </FieldSet>

          <Field orientation="horizontal" className="rounded-xl border bg-muted/50 p-4">
            <Checkbox id="agree" checked={agree} onCheckedChange={(v) => setAgree(!!v)} />
            <FieldLabel htmlFor="agree" className="text-xs leading-relaxed font-normal text-muted-foreground">
              {t("signup.consent")}
            </FieldLabel>
          </Field>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                {error}
                {exists && (
                  <span className="mt-1 block">
                    <Link href="/login" className="font-semibold underline underline-offset-3">
                      {t("signup.goSignIn")}
                    </Link>
                  </span>
                )}
              </AlertDescription>
            </Alert>
          )}

          <Button type="submit" size="lg" disabled={busy} className="h-11 w-full">
            {busy && <Spinner data-icon="inline-start" />}
            {busy ? t("signup.submitting") : t("signup.createLogin")}
            {!busy && <Icon.ArrowRight data-icon="inline-end" />}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <Icon.Lock className="size-3.5" /> {t("login.privacy")}
          </p>
        </FieldGroup>
      </form>
    </AuthSplit>
  );
}

function TextField({ id, label, value, onChange, type = "text", placeholder, autoComplete }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label}
        <span className="text-destructive">*</span>
      </FieldLabel>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-11"
      />
    </Field>
  );
}
