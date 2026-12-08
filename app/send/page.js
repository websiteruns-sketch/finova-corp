"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { Icon } from "@/components/icons";
import { PinPad } from "@/components/PinPad";
import { Logo } from "@/components/Brand";
import { SuspendedNotice } from "@/components/SuspendedNotice";
import { KycLockedNotice, isVerified } from "@/components/KycStatus";
import { openSupportChat } from "@/components/ChatWidget";
import { startRouteProgress } from "@/components/RouteProgress";
import { useBank } from "@/lib/store";
import { formatMoney, currencySymbol, maskNumber, getLocale } from "@/lib/format";
import { tRich } from "@/lib/trich";
import { OTP_LENGTH, maskEmail, maskPhone } from "@/lib/otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { AccountPicker } from "@/components/AccountPicker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";

// Each method declares the recipient fields it needs.
const METHODS = [
  {
    id: "instant",
    name: "Instant Transfer",
    label: "Instant",
    fee: "Free",
    icon: Icon.Bolt,
    tint: "bg-primary text-primary-foreground",
    fields: [
      { k: "name", label: "send.f.recipientName", ph: "Jane Doe" },
      { k: "account", label: "send.f.harborAccount", ph: "0979… or name@email.com" },
    ],
  },
  {
    id: "ach",
    name: "ACH Transfer",
    label: "ACH",
    fee: "Free",
    icon: Icon.Bank,
    tint: "bg-accent-100 text-accent-700",
    fields: [
      { k: "name", label: "send.f.recipientName", ph: "Jane Doe" },
      { k: "bank", label: "send.f.bankName", ph: "Chase Bank" },
      { k: "account", label: "send.f.accountNumber", ph: "000123456789", numeric: true },
      { k: "routing", label: "send.f.routing", ph: "021000021", numeric: true, len: 9 },
      { k: "accountType", label: "send.f.accountType", type: "select", options: ["Checking", "Savings"] },
    ],
  },
  {
    id: "wire",
    name: "Wire Transfer",
    label: "Wire",
    fee: "$25.00",
    icon: Icon.Globe,
    tint: "bg-muted text-foreground",
    fields: [
      { k: "name", label: "send.f.recipientName", ph: "Jane Doe" },
      { k: "bank", label: "send.f.beneficiaryBank", ph: "HSBC UK" },
      { k: "account", label: "send.f.accountIban", ph: "GB29 NWBK 6016…" },
      { k: "swift", label: "send.f.swift", ph: "HBUKGB4B" },
      { k: "address", label: "send.f.bankAddress", phKey: "send.f.cityCountry" },
      { k: "country", label: "send.f.country", ph: "United Kingdom" },
    ],
  },
];

const STEPS = ["method", "details", "amount", "review", "pin", "otp"];

// Display text for a method; `label` stays English because it's stored on
// the transaction.
const mName = (m) => t(`send.m.${m.id}.name`);
const mDesc = (m) => t(`send.m.${m.id}.desc`);
const mEta = (m) => t(`send.m.${m.id}.eta`);
const mFee = (m) => (m.fee === "Free" ? t("send.free") : m.fee);

// Floor for the processing screen, so a fast transfer doesn't flash past before
// anyone reads it. The request runs concurrently, so this is the whole cost
// when the network is quick rather than something added on top.
const MIN_PROCESSING_MS = 700;

export default function SendPage() {
  const router = useRouter();
  const { state, session, actions } = useBank();
  const [step, setStep] = useState("method");
  const [method, setMethod] = useState(null);
  const [form, setForm] = useState({});
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [fromId, setFromId] = useState(null);
  const [error, setError] = useState("");
  const [pinError, setPinError] = useState("");
  const [pinSignal, setPinSignal] = useState(0);
  const [result, setResult] = useState(null);
  const blockedLogged = useRef(false);

  const accounts = state?.accounts || [];
  const from = useMemo(
    () => accounts.find((a) => a.id === fromId) || accounts[0],
    [accounts, fromId]
  );

  // A member hitting Send while transfers are frozen is worth surfacing to
  // support, so record the blocked attempt (once per visit).
  useEffect(() => {
    if (!state?.txSuspended || blockedLogged.current) return;
    blockedLogged.current = true;
    actions.logActivity({
      kind: "transfer",
      title: "Tried to send money",
      detail: `Blocked — transfers are suspended (${state.txSuspendReason || "no reason given"})`,
      status: "blocked",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.txSuspended]);

  // Submit the transfer while the processing animation plays, not after it.
  // Waiting for the animation and then making the request meant roughly three
  // seconds of spinner; running them together costs only as long as the request
  // itself, with a short floor so the animation doesn't flash past.
  useEffect(() => {
    if (step !== "processing") return;
    let cancelled = false;
    const startedAt = Date.now();
    (async () => {
      const built = {
        name: form.name?.trim() || "Recipient",
        bank: form.bank?.trim() || (method?.id === "instant" ? "Finova Corp" : "External bank"),
        accountNumber: form.account ? maskNumber(form.account, 4) : "",
        method: method?.label,
        details: { ...form },
      };
      const res = await actions.sendMoney({
        fromAccountId: from.id,
        payee: built,
        amount,
        method: method.label,
        memo,
      });
      const remaining = MIN_PROCESSING_MS - (Date.now() - startedAt);
      if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || t("send.failed"));
        setStep("amount");
        return;
      }
      setResult({ recipient: built, amount, method, from, memo });
      setStep("success");
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  if (state.txSuspended)
    return (
      <Shell>
        <PageHeader title={t("action.send")} subtitle={t("send.unavailable")} />
        <main className="no-scrollbar flex flex-1 items-center justify-center px-5 pb-16">
          <SuspendedNotice variant="transactions" reason={state.txSuspendReason} />
        </main>
      </Shell>
    );

  if (!isVerified(state))
    return (
      <Shell>
        <PageHeader title={t("action.send")} subtitle="Verification required" />
        <main className="no-scrollbar flex flex-1 items-center justify-center px-5 pb-16">
          <KycLockedNotice action="send money" />
        </main>
      </Shell>
    );

  const recipientName = form.name || t("send.recipient");
  const titles = {
    method: t("action.send"),
    details: t("send.t.details"),
    amount: t("send.t.amount"),
    review: t("send.t.review"),
    pin: t("send.t.pin"),
    otp: t("send.t.otp"),
  };
  const subtitles = {
    method: t("send.s.method"),
    details: method && mName(method),
    amount: `${method ? mName(method) : ""} · ${recipientName}`,
    review: t("send.s.review"),
    pin: t("send.s.pin"),
    otp: t("send.s.otp", { n: OTP_LENGTH }),
  };

  const payee = () => ({
    name: form.name?.trim() || "Recipient",
    bank: form.bank?.trim() || (method.id === "instant" ? "Finova Corp" : "External bank"),
    accountNumber: form.account ? maskNumber(form.account, 4) : "",
    method: method.label,
    details: { ...form },
  });

  const confirmPin = (pin) => {
    if (!actions.verifyPin(pin)) {
      setPinError(t("send.wrongPin"));
      setPinSignal((n) => n + 1);
      actions.logActivity({
        kind: "security",
        title: "Wrong PIN on a transfer",
        detail: `Confirming ${method?.label} transfer to ${recipientName}`,
        amount,
        currency: from?.currency,
        method: method?.label,
        status: "failed",
      });
      return;
    }
    setError("");
    setStep("otp");
  };

  const confirmOtp = async (code) => {
    // Verified server-side only, where the code's expiry is enforced. No
    // client fallback: the static codes are gone, and trusting the browser on
    // a failed request would reopen exactly the hole this closes.
    let ok = false;
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (res.ok) ok = Boolean((await res.json()).ok);
      else if (res.status >= 500) {
        setError(t("send.otpServer"));
        return false;
      }
    } catch (e) {
      setError(t("send.otpNetwork"));
      return false;
    }

    if (!ok) {
      actions.logActivity({
        kind: "security",
        title: "Wrong verification code on a transfer",
        detail: `Confirming ${method?.label} transfer to ${recipientName}`,
        amount,
        currency: from?.currency,
        method: method?.label,
        status: "failed",
      });
      return false;
    }
    setError("");
    setStep("processing");
    return true;
  };

  return (
    <Shell>
      {step !== "success" && step !== "processing" && (
        <PageHeader
          title={titles[step]}
          subtitle={subtitles[step]}
          right={<StepDots step={step} />}
        />
      )}
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6">
        {step === "method" && (
          <MethodStep
            onPick={(m) => {
              setMethod(m);
              setForm({ accountType: "Checking" });
              setStep("details");
              actions.logActivity({
                kind: m.id === "wire" ? "withdrawal" : "transfer",
                title: m.id === "wire" ? "Started a withdrawal" : "Started a transfer",
                detail: `Chose ${m.name}`,
                method: m.label,
                status: "info",
              });
            }}
          />
        )}

        {step === "details" && (
          <DetailsStep
            method={method}
            form={form}
            onChange={(k, v) => setForm((f) => ({ ...f, [k]: v }))}
            onNext={() => setStep("amount")}
          />
        )}

        {step === "amount" && (
          <AmountStep
            from={from}
            accounts={accounts}
            amount={amount}
            memo={memo}
            error={error}
            onFrom={setFromId}
            onAmount={setAmount}
            onMemo={setMemo}
            onNext={() => {
              const amt = Number(amount);
              if (!amt || amt <= 0) return setError(t("send.invalidAmount"));
              if (amt > from.available) {
                actions.logActivity({
                  kind: method?.id === "wire" ? "withdrawal" : "transfer",
                  title: "Transfer attempt declined",
                  detail: `Insufficient funds in ${from.label} (available ${formatMoney(
                    from.available,
                    from.currency
                  )})`,
                  amount: amt,
                  currency: from.currency,
                  method: method?.label,
                  status: "failed",
                });
                return setError(t("send.insufficient"));
              }
              setError("");
              setStep("review");
            }}
          />
        )}

        {step === "review" && (
          <ReviewStep
            recipient={payee()}
            method={method}
            amount={amount}
            memo={memo}
            from={from}
            onConfirm={() => {
              setPinError("");
              setStep("pin");
            }}
            onBack={() => setStep("amount")}
          />
        )}

        {step === "pin" && (
          <div className="flex min-h-full animate-slide-up flex-col items-center pt-6">
            <span className="grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
              <Icon.Lock className="size-8" />
            </span>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {tRich("send.youreSending", {
                amount: <span className="font-semibold text-foreground">{formatMoney(Number(amount), from.currency)}</span>,
                name: recipientName,
              })}
            </p>
            <div className="mt-6 w-full">
              <PinPad onComplete={confirmPin} error={pinError} errorSignal={pinSignal} />
            </div>
            <Button variant="link" onClick={openSupportChat} className="mt-5">
              {t("send.forgotPin")}
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">{t("send.protected")}</p>
          </div>
        )}

        {step === "otp" && (
          <OtpStep
            amount={amount}
            currency={from.currency}
            recipientName={recipientName}
            email={session?.email || state.email}
            phone={session?.phone}
            onVerify={confirmOtp}
            onBack={() => setStep("pin")}
          />
        )}

        {step === "processing" && (
          <ProcessingStep amount={amount} currency={from.currency} recipientName={recipientName} />
        )}

        {step === "success" && result && (
          <SuccessStep data={result} onDone={() => {
            startRouteProgress();
            router.push("/dashboard");
          }} />
        )}
      </main>
    </Shell>
  );
}

/* ---------- Step 6: One-time code ---------- */
function OtpStep({ amount, currency, recipientName, email, phone, onVerify, onBack }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [seconds, setSeconds] = useState(45);
  const [resent, setResent] = useState(false);
  const [checking, setChecking] = useState(false);

  // Countdown before "Resend code" becomes available.
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const submit = async (value) => {
    if (value.length !== OTP_LENGTH || checking) return;
    setChecking(true);
    const ok = await onVerify(value);
    setChecking(false);
    if (!ok) {
      setError(t("send.otpWrong"));
      setShake((n) => n + 1);
      setCode("");
    }
  };

  const sentTo = [maskEmail(email), maskPhone(phone)].filter(Boolean);

  return (
    <div className="flex min-h-full animate-slide-up flex-col items-center pt-6">
      <span className="grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
        <Icon.Shield className="size-8" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{t("send.otpTitle")}</h2>
      <p className="mt-2 max-w-xs text-center text-sm text-muted-foreground">
        {sentTo.length > 0
          ? tRich("send.otpSentTo", {
              n: OTP_LENGTH,
              targets: sentTo.map((s, i) => (
                <span key={s}>
                  {i > 0 && t("send.and")}
                  <span className="font-semibold text-foreground">{s}</span>
                </span>
              )),
            })
          : t("send.otpSentFallback", { n: OTP_LENGTH })}
      </p>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        {t("send.toAuthorise", { amount: formatMoney(Number(amount), currency), name: recipientName })}
      </p>

      <Field data-invalid={!!error || undefined} className="mt-7 w-auto items-center">
        <FieldLabel htmlFor="otp" className="sr-only">
          {t("send.otpLabel")}
        </FieldLabel>
        <InputOTP
          key={shake}
          id="otp"
          autoFocus
          maxLength={OTP_LENGTH}
          pattern={REGEXP_ONLY_DIGITS}
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError("");
          }}
          onComplete={submit}
          disabled={checking}
          containerClassName={`justify-center ${error ? "animate-shake" : ""}`}
        >
          <InputOTPGroup className="gap-2">
            {Array.from({ length: OTP_LENGTH }).map((_, i) => (
              <InputOTPSlot
                key={i}
                index={i}
                aria-invalid={!!error || undefined}
                className="tabular h-14 w-11 rounded-xl border bg-card text-xl font-semibold first:rounded-xl last:rounded-xl"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {error && <FieldError className="text-center">{error}</FieldError>}
      </Field>

      <Button size="lg" onClick={() => submit(code)} disabled={code.length !== OTP_LENGTH || checking} className="mt-6 h-12 w-full rounded-xl">
        {checking && <Spinner data-icon="inline-start" />}
        {t("send.verifySend")}
      </Button>

      <div className="mt-4 flex items-center gap-1.5 text-sm">
        <span className="text-muted-foreground">{t("send.didntGet")}</span>
        {seconds > 0 ? (
          <span className="text-muted-foreground">{t("send.resendIn", { s: seconds })}</span>
        ) : (
          <Button
            variant="link"
            className="h-auto p-0"
            onClick={() => {
              setSeconds(45);
              setResent(true);
              setTimeout(() => setResent(false), 2500);
            }}
          >
            {t("send.resend")}
          </Button>
        )}
      </div>
      {resent && <p className="mt-2 text-xs font-medium text-primary">{t("send.resent")}</p>}

      <Button variant="ghost" onClick={onBack} className="mt-4">
        {t("common.back")}
      </Button>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">{t("send.protected")}</p>
    </div>
  );
}

function ProcessingStep({ amount, currency, recipientName }) {
  const stages = [t("send.stage1"), t("send.stage2"), t("send.stage3")];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => Math.min(v + 1, stages.length - 1)), 780);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex min-h-full animate-fade-in flex-col items-center justify-center py-10">
      <div className="relative grid size-24 place-items-center">
        <span className="absolute inset-0 rounded-full border-4 border-accent" />
        <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-primary" />
        <Icon.Shield className="size-9 text-primary" />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{t("send.sending")}</p>
      <p className="tabular text-3xl font-semibold tracking-tight">{formatMoney(Number(amount), currency)}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("send.toName", { name: recipientName })}</p>

      <ol className="mt-7 flex flex-col gap-2.5">
        {stages.map((s, idx) => {
          const done = idx < i;
          const active = idx === i;
          return (
            <li key={s} className="flex items-center gap-2.5">
              <span
                className={`grid size-5 place-items-center rounded-full ${
                  done ? "bg-primary text-primary-foreground" : active ? "border-2 border-primary" : "border-2 border-border"
                }`}
              >
                {done ? <Icon.Check className="size-3" strokeWidth={3} /> : active ? <Spinner className="size-3" /> : null}
              </span>
              <span className={`text-sm ${idx <= i ? "font-medium" : "text-muted-foreground"}`}>{s}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-7 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon.Lock className="size-3.5" /> {t("send.dontClose")}
      </div>
    </div>
  );
}

function StepDots({ step }) {
  const idx = STEPS.indexOf(step);
  return (
    <div className="flex items-center gap-1" aria-label={t("send.stepOf", { n: idx + 1, total: STEPS.length })}>
      {STEPS.map((s, i) => (
        <span key={s} className={`h-1.5 rounded-full transition-all ${i <= idx ? "w-4 bg-primary" : "w-1.5 bg-foreground/15"}`} />
      ))}
    </div>
  );
}

/* ---------- Step 1: Method ---------- */
function MethodStep({ onPick }) {
  return (
    <div className="flex animate-slide-up flex-col gap-3">
      <h2 className="mt-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("send.chooseMethod")}</h2>
      <ItemGroup className="gap-2.5">
        {METHODS.map((m) => {
          const I = m.icon;
          return (
            <Item key={m.id} render={<button type="button" onClick={() => onPick(m)} />} variant="outline" className="w-full bg-card text-left">
              <ItemMedia className={`size-11 rounded-full ${m.tint}`}>
                <I className="size-5" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{mName(m)}</ItemTitle>
                <ItemDescription className="text-xs">{mDesc(m)}</ItemDescription>
              </ItemContent>
              <ItemActions className="flex-col items-end gap-0.5">
                <Badge variant={m.fee === "Free" ? "secondary" : "outline"}>{mFee(m)}</Badge>
                <span className="text-[11px] text-muted-foreground">{mEta(m)}</span>
              </ItemActions>
            </Item>
          );
        })}
      </ItemGroup>
      <Alert className="mt-2">
        <Icon.Shield />
        <AlertDescription>{t("send.allEncrypted")}</AlertDescription>
      </Alert>
    </div>
  );
}

/* ---------- Step 2: Recipient details ---------- */
function DetailsStep({ method, form, onChange, onNext }) {
  const required = method.fields.filter((f) => f.type !== "select");
  const valid = required.every((f) => (form[f.k] || "").trim().length > 0);

  return (
    <form
      className="flex min-h-full animate-slide-up flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onNext();
      }}
    >
      <Item variant="outline" className="mt-2 bg-card">
        <ItemMedia className={`size-11 rounded-full ${method.tint}`}>
          <method.icon className="size-5" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{mName(method)}</ItemTitle>
          <ItemDescription className="text-xs">
            {t("send.feeArrives", { fee: mFee(method), eta: mEta(method) })}
          </ItemDescription>
        </ItemContent>
      </Item>

      <FieldGroup className="mt-5 gap-4">
        {method.fields.map((f) => (
          <Field key={f.k}>
            <FieldLabel htmlFor={`f-${f.k}`}>{t(f.label)}</FieldLabel>
            {f.type === "select" ? (
              <NativeSelect id={`f-${f.k}`} value={form[f.k] || f.options[0]} onChange={(e) => onChange(f.k, e.target.value)} size="lg" className="w-full bg-card">
                {f.options.map((o) => (
                  <NativeSelectOption key={o} value={o}>
                    {t(`send.opt.${o.toLowerCase()}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            ) : (
              <Input
                id={`f-${f.k}`}
                value={form[f.k] || ""}
                inputMode={f.numeric ? "numeric" : "text"}
                onChange={(e) => {
                  let v = e.target.value;
                  if (f.numeric) v = v.replace(/[^0-9]/g, "");
                  if (f.len) v = v.slice(0, f.len);
                  onChange(f.k, v);
                }}
                placeholder={f.phKey ? t(f.phKey) : f.ph}
                className="h-11 bg-card"
              />
            )}
          </Field>
        ))}
      </FieldGroup>

      <Button type="submit" size="lg" disabled={!valid} className="mt-auto h-12 w-full rounded-xl">
        {t("send.continue")}
      </Button>
    </form>
  );
}

/* ---------- Step 3: Amount ---------- */
function AmountStep({ from, accounts, amount, memo, error, onFrom, onAmount, onMemo, onNext }) {
  const sym = currencySymbol(from.currency);
  return (
    <form
      className="flex min-h-full animate-slide-up flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
    >
      <h2 className="mt-1 mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("send.fromAccount")}</h2>
      <AccountPicker accounts={accounts.map((a) => ({ ...a, balance: a.available }))} value={from.id} onChange={onFrom} />

      <Field data-invalid={!!error || undefined} className="mt-8 items-center">
        <FieldLabel htmlFor="amount" className="text-xs font-normal text-muted-foreground">
          {t("send.youSend")}
        </FieldLabel>
        <div className="flex items-center justify-center">
          <span className="mr-1 text-3xl font-semibold text-muted-foreground">{sym}</span>
          <input
            id="amount"
            autoFocus
            inputMode="decimal"
            value={amount}
            onChange={(e) => onAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder="0.00"
            aria-invalid={!!error || undefined}
            className="tabular field-sizing-content max-w-60 min-w-[3ch] bg-transparent text-left text-5xl font-semibold tracking-tight outline-hidden placeholder:text-muted-foreground/40"
          />
        </div>
        <FieldDescription className="text-center text-xs">
          {t("send.availableAmt", { amount: formatMoney(from.available, from.currency) })}
        </FieldDescription>
        {error && <FieldError className="text-center">{error}</FieldError>}
      </Field>

      <div className="mt-4 flex justify-center gap-2">
        {[100, 500, 1000].map((v) => (
          <Button key={v} type="button" variant="outline" size="sm" className="rounded-full" onClick={() => onAmount(String(v))}>
            {sym}
            {v}
          </Button>
        ))}
        <Button type="button" variant="secondary" size="sm" className="rounded-full" onClick={() => onAmount(String(from.available))}>
          {t("send.max")}
        </Button>
      </div>

      <Field className="mt-8">
        <FieldLabel htmlFor="memo">{t("send.note")}</FieldLabel>
        <Input id="memo" value={memo} onChange={(e) => onMemo(e.target.value)} placeholder={t("send.notePh")} className="h-11 bg-card" />
      </Field>

      <Button type="submit" size="lg" className="mt-auto h-12 w-full rounded-xl">
        {t("send.reviewTransfer")}
      </Button>
    </form>
  );
}

/* ---------- Step 4: Review ---------- */
function ReviewStep({ recipient, method, amount, memo, from, onConfirm, onBack }) {
  const fee = method.id === "wire" ? 25 : 0;
  const amt = Number(amount) || 0;
  const lines = [
    [t("send.r.from"), from.label, maskNumber(from.number)],
    [t("send.r.to"), recipient.name, `${recipient.bank}${recipient.accountNumber ? ` · ${recipient.accountNumber}` : ""}`],
    recipient.details?.swift && [t("send.f.swift"), recipient.details.swift],
    recipient.details?.routing && [t("send.r.routing"), recipient.details.routing],
    [t("send.r.method"), mName(method), t("send.r.arrivesIn", { eta: mEta(method) })],
    memo && [t("send.r.note"), memo],
    [t("send.r.fee"), fee ? formatMoney(fee, from.currency) : t("send.free")],
  ].filter(Boolean);
  return (
    <div className="flex min-h-full animate-slide-up flex-col">
      <div className="mt-2 flex flex-col items-center">
        <p className="text-xs text-muted-foreground">{t("send.youreSendingShort")}</p>
        <p className="tabular mt-1 text-4xl font-semibold tracking-tight">{formatMoney(amt, from.currency)}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("send.toName", { name: recipient.name })}</p>
      </div>

      <Card className="mt-6">
        <CardContent className="flex flex-col">
          {lines.map(([label, value, sub], i) => (
            <div key={label}>
              {i > 0 && <Separator />}
              <Line label={label} value={value} sub={sub} />
            </div>
          ))}
        </CardContent>
        <CardFooter className="justify-between">
          <span className="text-sm text-muted-foreground">{t("common.total")}</span>
          <span className="tabular text-base font-semibold tracking-tight">{formatMoney(amt + fee, from.currency)}</span>
        </CardFooter>
      </Card>

      <Alert className="mt-4">
        <Icon.Shield />
        <AlertDescription>{t("send.reviewShield")}</AlertDescription>
      </Alert>

      <div className="mt-auto flex flex-col gap-2 pt-6">
        <Button size="lg" onClick={onConfirm} className="h-12 w-full rounded-xl">
          {t("send.continuePin")}
        </Button>
        <Button variant="ghost" onClick={onBack} className="w-full">
          {t("send.editDetails")}
        </Button>
      </div>
    </div>
  );
}

function Line({ label, value, sub }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="flex flex-col items-end text-right text-sm">
        <span className="font-semibold">{value}</span>
        {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
      </span>
    </div>
  );
}

/* ---------- Step 5: Success ---------- */
function SuccessStep({ data, onDone }) {
  const { recipient, amount, method, from, memo } = data;
  const amt = Number(amount);
  const fee = method.id === "wire" ? 25 : 0;
  const total = amt + fee;
  // Outgoing transfers are held until support approves them.
  const statusText = t("tx.pending");
  const d = recipient.details || {};

  const [meta] = useState(() => {
    const now = new Date();
    return {
      ref: "MW" + Date.now().toString().slice(-8),
      txId: "TXN-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
      dateStr: now.toLocaleDateString(getLocale(), { weekday: "short", month: "short", day: "numeric", year: "numeric" }),
      timeStr: now.toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" }),
    };
  });

  // Rows used for both the on-screen summary and the generated receipt image.
  const rows = [
    [t("send.rc.amount"), formatMoney(amt, from.currency)],
    [t("send.r.fee"), fee ? formatMoney(fee, from.currency) : t("send.free")],
    [t("send.rc.totalDebited"), formatMoney(total, from.currency)],
    [t("send.rc.recipient"), recipient.name],
    recipient.bank && [t("send.rc.recipientBank"), recipient.bank],
    recipient.accountNumber && [t("send.rc.recipientAccount"), recipient.accountNumber],
    d.routing && [t("send.rc.routing"), d.routing],
    d.swift && [t("send.f.swift"), d.swift],
    d.country && [t("send.f.country"), d.country],
    [t("send.fromAccount"), from.label],
    [t("send.rc.fromNumber"), maskNumber(from.number)],
    [t("send.r.method"), mName(method)],
    [t("acct.currency"), from.currency],
    [t("send.rc.eta"), mEta(method)],
    memo && [t("send.r.note"), memo],
    [t("tx.date"), meta.dateStr],
    [t("tx.time"), meta.timeStr],
    [t("tx.reference"), meta.ref],
    [t("send.rc.txId"), meta.txId],
  ].filter(Boolean);

  const [sharing, setSharing] = useState(false);
  const share = async () => {
    setSharing(true);
    try {
      await generateReceipt({
        amountStr: formatMoney(amt, from.currency),
        status: statusText,
        recipientName: recipient.name,
        rows,
        ref: meta.ref,
      });
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="flex min-h-full animate-fade-in flex-col items-center pt-8">
      <span className="grid size-20 animate-check-pop place-items-center rounded-full bg-primary text-primary-foreground shadow-hero">
        <Icon.Check className="size-10" strokeWidth={3} />
      </span>
      <h2 className="mt-5 text-2xl font-semibold tracking-tight">{t("send.submitted")}</h2>
      <p className="tabular mt-1 text-3xl font-semibold tracking-tight">{formatMoney(amt, from.currency)}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("send.toName", { name: recipient.name })}</p>
      <Badge variant="outline" className="mt-3">
        <span className="size-1.5 rounded-full bg-accent-500" />
        {statusText}
      </Badge>
      <p className="mt-2 max-w-xs text-center text-xs text-muted-foreground">
        {t("send.onHold")}
      </p>

      {/* receipt */}
      <Card className="mt-6 w-full gap-0 py-0">
        <CardHeader className="flex items-center justify-between border-b border-dashed py-3">
          <CardTitle className="flex items-center gap-2 font-semibold">
            <Logo showText={false} className="h-6" />
            {t("send.receipt")}
          </CardTitle>
          <Icon.Check className="size-5 text-primary" strokeWidth={2.5} />
        </CardHeader>
        <CardContent className="flex flex-col">
          {rows.map(([label, value], i) => (
            <div key={label}>
              {i > 0 && <Separator />}
              <div className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-xs text-muted-foreground">{label}</span>
                <span className="max-w-[62%] text-right text-sm font-semibold wrap-break-word">{value}</span>
              </div>
            </div>
          ))}
        </CardContent>
        <CardFooter className="justify-center border-dashed bg-transparent text-[11px] text-muted-foreground">
          {t("send.receiptFooter")}
        </CardFooter>
      </Card>

      <div className="mt-auto flex w-full flex-col gap-2 pt-6">
        <Button variant="outline" size="lg" onClick={share} disabled={sharing} className="h-12 w-full rounded-xl">
          {sharing ? <Spinner data-icon="inline-start" /> : <Icon.Share data-icon="inline-start" />}
          {sharing ? t("send.preparing") : t("send.shareReceipt")}
        </Button>
        <Button size="lg" onClick={onDone} className="h-12 w-full rounded-xl">
          {t("common.done")}
        </Button>
      </div>
    </div>
  );
}

// The Finova bridge mark (same artwork as components/Brand.js), drawn with
// Path2D so the receipt image carries the logo without loading an image.
const BRIDGE_PATHS = [
  ["M205 82 330 152v225H205zm590 0-125 70v225h125z", 1],
  ["m205 82 22 14v263l-22 18zm590 0-22 14v263l22 18z", 0.72],
  ["M330 204h44v92h-44zm296 0h44v92h-44z", 1],
  ["M156 390h688v30H156zm72-8c51-110 144-172 272-172s221 62 272 172h-31c-49-91-130-142-241-142s-192 51-241 142z", 1, "evenodd"],
  ["M270 348h9v44h-9zm50-60h9v104h-9zm55-43h9v147h-9zm60-25h9v172h-9zm286 128h9v44h-9zm-50-60h9v104h-9zm-55-43h9v147h-9zm-60-25h9v172h-9z", 0.66],
  ["M135 389h730l-24 26H159zM220 414h62v56h-62zm498 0h62v56h-62z", 1],
  ["M165 472c58-20 114-20 172 0 58 20 116 20 174 0 58-20 114-20 172 0 51 18 101 19 152 4v18c-54 18-108 17-162-2-58-20-114-20-172 0-58 20-116 20-174 0-54-19-108-19-162 0z", 1],
  ["M236 511c38-12 76-12 114 0 38 12 76 12 114 0 38-12 76-12 114 0 38 12 76 12 114 0v16c-38 13-76 13-114 0-38-12-76-12-114 0-38 13-76 13-114 0-38-12-76-12-114 0z", 0.48],
];

function drawBridgeMark(ctx, x, y, w, color = "#ffffff") {
  const scale = w / 750; // mark spans x 125–875, y 72–537 in artwork units
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-125, -72);
  ctx.fillStyle = color;
  for (const [d, alpha, rule] of BRIDGE_PATHS) {
    ctx.globalAlpha = alpha;
    ctx.fill(new Path2D(d), rule || "nonzero");
  }
  ctx.restore();
}

// Draw a branded, detailed receipt to a PNG and share (or download) it.
async function generateReceipt({ amountStr, status, recipientName, rows, ref }) {
  const FONT = "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif";
  const scale = 2;
  const width = 660;
  const pad = 48;
  const headerH = 240;
  const rowH = 52;
  const footerH = 130;
  const height = headerH + rows.length * rowH + footerH;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.textBaseline = "alphabetic";

  // background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // header
  ctx.fillStyle = "#9c1c24";
  ctx.fillRect(0, 0, width, headerH);
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 28px ${FONT}`;
  ctx.fillText("Finova Corp", pad, 62);
  drawBridgeMark(ctx, width - pad - 104, 26, 104);
  ctx.font = `500 15px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(t("send.receipt"), pad, 88);

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText(amountStr, pad, 168);

  // status pill
  const pillText = status.toUpperCase();
  ctx.font = `700 13px ${FONT}`;
  const pw = ctx.measureText(pillText).width + 28;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  roundRect(ctx, pad, 190, pw, 30, 15);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(pillText, pad + 14, 210);

  ctx.font = `500 14px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "right";
  ctx.fillText(t("send.img.toName", { name: recipientName }), width - pad, 210);
  ctx.textAlign = "left";

  // rows
  let y = headerH + 42;
  rows.forEach(([label, value]) => {
    ctx.fillStyle = "#8a93a3";
    ctx.font = `500 14px ${FONT}`;
    ctx.fillText(String(label), pad, y);
    ctx.fillStyle = "#14161d";
    ctx.font = `600 16px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(clip(ctx, String(value), width - pad * 2 - 140), width - pad, y);
    ctx.textAlign = "left";
    ctx.strokeStyle = "#eef1f7";
    ctx.beginPath();
    ctx.moveTo(pad, y + 20);
    ctx.lineTo(width - pad, y + 20);
    ctx.stroke();
    y += rowH;
  });

  // footer
  ctx.fillStyle = "#8a93a3";
  ctx.font = `500 13px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(t("send.img.footer"), width / 2, y + 24);
  ctx.fillText(t("send.img.questions", { email: "support@finovacorp.online" }), width / 2, y + 46);
  ctx.textAlign = "left";

  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  if (!blob) return;
  const file = new File([blob], `FinovaCorporateBank-Receipt-${ref}.png`, { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: t("send.receipt"), text: t("send.img.shareText", { amount: amountStr }) });
      return;
    }
  } catch (e) {
    /* user cancelled or unsupported — fall back to download */
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(url);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clip(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > maxWidth) s = s.slice(0, -1);
  return s + "…";
}
