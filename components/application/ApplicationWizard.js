"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Camera,
  CircleCheck,
  FileText,
  Fingerprint,
  IdCard,
  KeyRound,
  Landmark,
  LogOut,
  MapPin,
  Receipt,
  ScanFace,
  ShieldCheck,
  Upload,
  UserRound,
  Users,
} from "lucide-react";
import { useBank } from "@/lib/store";
import { getSupabase } from "@/lib/supabase/client";
import { downscaleToBlob } from "@/lib/uploads";
import { getLanguage, t } from "@/lib/i18n";
import { tRich } from "@/lib/trich";
import {
  COUNTRY_CODES,
  DOCS,
  OPTIONS,
  countryName,
  isShown,
  stepsFor,
  validateStep,
} from "@/lib/application";
import { Logo } from "@/components/Brand";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

// Phases 2–3 of opening an account, shown full-screen to a signed-in,
// verified applicant whose application is still open. Every step is saved to
// the server as they go, so they can leave and pick up where they stopped.

const STEP_ICONS = {
  personal: UserRound,
  address: MapPin,
  employment: Briefcase,
  tax: Landmark,
  company: Building2,
  companyAddress: MapPin,
  businessProfile: Briefcase,
  representative: Users,
  identity: IdCard,
  selfie: ScanFace,
  proofOfAddress: Receipt,
  companyDocs: FileText,
  security: KeyRound,
  review: BadgeCheck,
};

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";

const has = (key) => t(key) !== key;

async function api(method, body) {
  const res = await fetch("/api/application", {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({ ok: false }));
  return json;
}

// First step with something missing, so a returning applicant lands there.
function firstOpenStep(steps, app) {
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (s.id === "security") {
      if (!app.data.pinSet) return i;
      continue;
    }
    if (s.id === "review") return i;
    if (Object.keys(validateStep(s, app.data, app.documents)).length) return i;
  }
  return 0;
}

export function ApplicationWizard() {
  const { state, session, actions, refresh } = useBank();
  const [app, setApp] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [idx, setIdx] = useState(0);
  const topRef = useRef(null);

  const load = useCallback(async () => {
    const r = await api("GET");
    if (!r.ok) return setLoadError(true);
    setApp(r);
    setIdx(firstOpenStep(stepsFor(r.accountType), r));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const steps = useMemo(() => (app ? stepsFor(app.accountType) : []), [app?.accountType]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (i) => {
    setIdx(i);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  if (loadError) {
    return (
      <Centered>
        <Alert variant="destructive" className="max-w-sm">
          <AlertTitle>{t("app.loadErrorTitle")}</AlertTitle>
          <AlertDescription>{t("app.loadError")}</AlertDescription>
        </Alert>
        <Button className="mt-4" onClick={() => location.reload()}>
          {t("app.retry")}
        </Button>
      </Centered>
    );
  }
  if (!app) {
    return (
      <Centered>
        <Spinner className="size-6 text-primary" />
      </Centered>
    );
  }

  const step = steps[idx];
  const corporate = app.accountType === "corporate";
  const phaseSteps = (p) => steps.map((s, i) => ({ s, i })).filter(({ s }) => s.phase === p);
  const stepDone = (s) =>
    s.id === "security" ? !!app.data.pinSet : s.id === "review" ? false : Object.keys(validateStep(s, app.data, app.documents)).length === 0;
  // Phase 1 (login) counts as the first finished step.
  const progress = Math.round(((idx + 1) / (steps.length + 1)) * 100);
  const inPhase = phaseSteps(step.phase);
  const posInPhase = inPhase.findIndex(({ i }) => i === idx) + 1;
  const firstName = (state?.name || "").split(" ")[0];

  const update = (patch) => setApp((a) => ({ ...a, ...patch }));

  return (
    <div className="min-h-dvh w-full bg-muted/40">
      {/* top bar */}
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo className="h-8" />
            <Separator orientation="vertical" className="hidden h-6 sm:block" />
            <span className="hidden text-sm font-medium text-muted-foreground sm:inline">{t("app.title")}</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={actions.logout}>
              <LogOut data-icon="inline-start" />
              <span className="hidden sm:inline">{t("app.saveExit")}</span>
            </Button>
          </div>
        </div>
        <Progress value={progress} className="h-1 rounded-none" aria-label={t("app.progress")} />
      </header>

      <div ref={topRef} className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:py-10">
        {/* phase navigator */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-6">
            <div>
              <p className="text-sm text-muted-foreground">{t("app.hello", { name: firstName || "" })}</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{corporate ? t("app.headingCorp") : t("app.heading")}</p>
            </div>
            <PhaseBlock n={1} title={t("app.phase1")} done>
              <NavItem icon={CircleCheck} label={t("app.phase1Done")} state="done" />
            </PhaseBlock>
            {[2, 3].map((p) => (
              <PhaseBlock key={p} n={p} title={p === 2 ? (corporate ? t("app.phase2Corp") : t("app.phase2")) : t("app.phase3")} done={phaseSteps(p).every(({ s }) => stepDone(s))}>
                {phaseSteps(p).map(({ s, i }) => (
                  <NavItem
                    key={s.id}
                    icon={STEP_ICONS[s.id]}
                    label={t(`app.step.${s.id}.title`)}
                    state={i === idx ? "active" : stepDone(s) ? "done" : "todo"}
                    onClick={i <= idx || stepDone(steps[i - 1] || s) ? () => go(i) : undefined}
                  />
                ))}
              </PhaseBlock>
            ))}
            <Card size="sm" className="bg-transparent">
              <CardContent className="flex gap-3 text-xs text-muted-foreground">
                <ShieldCheck className="size-5 shrink-0 text-primary" />
                {t("app.secureNote")}
              </CardContent>
            </Card>
          </div>
        </aside>

        <main className="min-w-0">
          {/* mobile phase header */}
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <Badge variant="secondary">
              {t("app.phaseOf", { n: step.phase, total: 3 })} ·{" "}
              {step.phase === 2 ? (corporate ? t("app.phase2Corp") : t("app.phase2")) : t("app.phase3")}
            </Badge>
            <span className="text-xs text-muted-foreground">{t("app.stepOf", { n: posInPhase, total: inPhase.length })}</span>
          </div>

          {app.stage === "info_requested" && (
            <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
              <FileText />
              <AlertTitle>{t("app.changesTitle")}</AlertTitle>
              <AlertDescription className="text-current/80">{state?.applicationNote || app.note || t("app.changesBody")}</AlertDescription>
            </Alert>
          )}

          <StepView
            key={step.id}
            step={step}
            app={app}
            corporate={corporate}
            uid={session?.userId}
            onUpdate={update}
            onBack={idx > 0 ? () => go(idx - 1) : null}
            onNext={() => go(Math.min(idx + 1, steps.length - 1))}
            onEdit={(id) => go(steps.findIndex((s) => s.id === id))}
            onSubmitted={refresh}
            steps={steps}
          />
        </main>
      </div>
    </div>
  );
}

function Centered({ children }) {
  return <div className="grid min-h-dvh w-full place-items-center bg-muted/40 p-6"><div className="flex flex-col items-center">{children}</div></div>;
}

function PhaseBlock({ n, title, done, children }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="mb-1 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        <span className={`grid size-5 place-items-center rounded-full text-[10px] ${done ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
          {done ? "✓" : n}
        </span>
        {t("app.phaseN", { n })} · {title}
      </p>
      {children}
    </div>
  );
}

function NavItem({ icon: I, label, state, onClick }) {
  const cls =
    state === "active"
      ? "bg-card font-semibold text-foreground ring-1 ring-foreground/10 shadow-sm"
      : state === "done"
      ? "text-foreground"
      : "text-muted-foreground";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors enabled:hover:bg-card ${cls}`}
    >
      <I className={`size-4 shrink-0 ${state === "done" ? "text-primary" : ""}`} />
      <span className="flex-1 truncate">{label}</span>
      {state === "done" && <CircleCheck className="size-4 text-primary" />}
    </button>
  );
}

/* ------------------------------------------------------------------ */

function StepView({ step, app, corporate, uid, onUpdate, onBack, onNext, onEdit, onSubmitted, steps }) {
  const I = STEP_ICONS[step.id];
  const titleKey = `app.step.${step.id}.${corporate && has(`app.step.${step.id}.titleCorp`) ? "titleCorp" : "title"}`;
  const descKey = `app.step.${step.id}.${corporate && has(`app.step.${step.id}.descCorp`) ? "descCorp" : "desc"}`;

  return (
    <Card className="animate-fade-in">
      <CardHeader className="gap-3 border-b pb-5">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <I className="size-6" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t(titleKey)}</h1>
            <p className="text-sm text-muted-foreground">{t(descKey)}</p>
          </div>
        </div>
      </CardHeader>
      {step.id === "security" ? (
        <SecurityStep app={app} onUpdate={onUpdate} onBack={onBack} onNext={onNext} />
      ) : step.id === "review" ? (
        <ReviewStep app={app} steps={steps} corporate={corporate} onUpdate={onUpdate} onBack={onBack} onEdit={onEdit} onSubmitted={onSubmitted} />
      ) : (
        <FormStep step={step} app={app} uid={uid} corporate={corporate} onUpdate={onUpdate} onBack={onBack} onNext={onNext} />
      )}
    </Card>
  );
}

function StepFooter({ onBack, busy, nextLabel, onNext, disabled, type = "button" }) {
  return (
    <CardFooter className="flex-col-reverse gap-2 border-t bg-transparent pt-5 sm:flex-row sm:justify-between">
      {onBack ? (
        <Button variant="ghost" type="button" onClick={onBack} className="w-full sm:w-auto">
          {t("common.back")}
        </Button>
      ) : (
        <span />
      )}
      <Button type={type} onClick={onNext} disabled={busy || disabled} size="lg" className="h-11 w-full sm:w-auto sm:min-w-44">
        {busy && <Spinner data-icon="inline-start" />}
        {nextLabel || t("app.continue")}
      </Button>
    </CardFooter>
  );
}

/* ---------- generic form step ---------- */

function FormStep({ step, app, uid, corporate, onUpdate, onBack, onNext }) {
  const [draft, setDraft] = useState(() => ({ ...app.data }));
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");

  const set = (k, v) => {
    setDraft((d) => ({ ...d, [k]: v }));
    if (tried) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e?.preventDefault();
    setTried(true);
    const errs = validateStep(step, draft, app.documents);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`f-${first}`)?.focus?.();
      document.getElementById(`f-${first}`)?.scrollIntoView?.({ block: "center", behavior: "smooth" });
      return;
    }
    setBusy(true);
    setSaveError("");
    const patch = {};
    for (const f of step.fields) patch[f.k] = isShown(f, draft) ? draft[f.k] ?? "" : "";
    const r = step.fields.length ? await api("POST", { action: "save", data: patch }) : { ok: true, data: app.data };
    setBusy(false);
    if (!r.ok) return setSaveError(r.error || t("app.saveFailed"));
    onUpdate({ data: r.data });
    onNext();
  };

  const visible = step.fields.filter((f) => isShown(f, draft));
  const docs = (step.docs || []).filter((d) => isShown(d, draft));

  return (
    <form onSubmit={submit} noValidate>
      <CardContent className="flex flex-col gap-6 py-6">
        {step.id === "selfie" && <SelfieTips />}
        {visible.length > 0 && (
          <FieldGroup className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {visible.map((f) => (
              <div key={f.k} className={f.half ? "" : "sm:col-span-2"}>
                <FormField f={f} value={draft[f.k]} error={errors[f.k]} onChange={(v) => set(f.k, v)} corporate={corporate} />
              </div>
            ))}
          </FieldGroup>
        )}
        {docs.length > 0 && (
          <div className="flex flex-col gap-4">
            {step.id === "identity" && <p className="text-sm font-medium">{t("app.uploadId")}</p>}
            <div className={`grid gap-4 ${docs.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {docs.map((d) => (
                <DocUpload
                  key={d.type}
                  type={d.type}
                  uid={uid}
                  optional={!(typeof d.required === "function" ? d.required(draft) : d.required)}
                  doc={app.documents.find((x) => x.type === d.type)}
                  error={errors[d.type]}
                  onDocuments={(documents) => {
                    onUpdate({ documents });
                    setErrors((e) => ({ ...e, [d.type]: undefined }));
                  }}
                />
              ))}
            </div>
          </div>
        )}
        {saveError && (
          <Alert variant="destructive">
            <AlertDescription>{saveError}</AlertDescription>
          </Alert>
        )}
      </CardContent>
      <StepFooter onBack={onBack} busy={busy} type="submit" />
    </form>
  );
}

function fieldLabel(k, corporate) {
  return t(corporate && has(`app.f.${k}Corp`) ? `app.f.${k}Corp` : `app.f.${k}`);
}

function FormField({ f, value, error, onChange, corporate }) {
  const id = `f-${f.k}`;
  const label = fieldLabel(f.k, corporate);
  const hintKey = `app.h.${f.k}`;
  const invalid = !!error || undefined;
  const required = typeof f.required === "function" ? true : f.required;
  const errText = error ? t(`app.err.${error}`) : null;
  const locale = getLanguage();

  const countries = useMemo(() => {
    if (f.type !== "country") return [];
    return COUNTRY_CODES.map((c) => ({ c, n: countryName(c, locale) })).sort((a, b) => a.n.localeCompare(b.n, locale));
  }, [f.type, locale]);

  const labelEl = (
    <FieldLabel htmlFor={id}>
      {label}
      {!required && <span className="font-normal text-muted-foreground">{t("app.optional")}</span>}
    </FieldLabel>
  );

  if (f.type === "radio") {
    return (
      <FieldSet data-invalid={invalid}>
        <FieldLegend variant="label">{label}</FieldLegend>
        <RadioGroup id={id} value={value || ""} onValueChange={onChange} className={`grid gap-2 ${OPTIONS[f.options].length > 2 ? "sm:grid-cols-2" : "grid-cols-2"}`}>
          {OPTIONS[f.options].map((o) => (
            <FieldLabel key={o} htmlFor={`${id}-${o}`} className="cursor-pointer">
              <Field orientation="horizontal" className="px-3.5 py-3">
                <RadioGroupItem value={o} id={`${id}-${o}`} aria-invalid={invalid} />
                <span className="text-sm font-medium">{t(`app.opt.${f.options}.${o}`)}</span>
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
        {has(hintKey) && <FieldDescription>{t(hintKey)}</FieldDescription>}
        {errText && <FieldError>{errText}</FieldError>}
      </FieldSet>
    );
  }

  if (f.type === "multi") {
    const list = Array.isArray(value) ? value : [];
    const toggle = (o) => onChange(list.includes(o) ? list.filter((x) => x !== o) : [...list, o]);
    return (
      <FieldSet data-invalid={invalid}>
        <FieldLegend variant="label">{label}</FieldLegend>
        <FieldDescription>{has(hintKey) ? t(hintKey) : t("app.selectAll")}</FieldDescription>
        <div id={id} tabIndex={-1} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {OPTIONS[f.options].map((o) => (
            <label
              key={o}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 text-sm font-medium transition-colors ${
                list.includes(o) ? "border-primary bg-primary/5" : "hover:bg-muted/50"
              }`}
            >
              <Checkbox checked={list.includes(o)} onCheckedChange={() => toggle(o)} aria-invalid={invalid} />
              {t(`app.opt.${f.options}.${o}`)}
            </label>
          ))}
        </div>
        {errText && <FieldError>{errText}</FieldError>}
      </FieldSet>
    );
  }

  let control;
  if (f.type === "select" || f.type === "country") {
    control = (
      <NativeSelect id={id} value={value || ""} onChange={(e) => onChange(e.target.value)} size="lg" className="w-full" aria-invalid={invalid}>
        <NativeSelectOption value="" disabled>
          {t("app.select")}
        </NativeSelectOption>
        {f.type === "country"
          ? countries.map(({ c, n }) => (
              <NativeSelectOption key={c} value={c}>
                {n}
              </NativeSelectOption>
            ))
          : OPTIONS[f.options].map((o) => (
              <NativeSelectOption key={o} value={o}>
                {t(`app.opt.${f.options}.${o}`)}
              </NativeSelectOption>
            ))}
      </NativeSelect>
    );
  } else if (f.type === "textarea") {
    control = <Textarea id={id} value={value || ""} onChange={(e) => onChange(e.target.value)} rows={3} aria-invalid={invalid} />;
  } else {
    const props =
      f.type === "date"
        ? { type: "date" }
        : f.type === "phone"
        ? { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "+1 555 010 0000" }
        : f.type === "number"
        ? { inputMode: "decimal", placeholder: "0–100" }
        : { type: "text" };
    control = (
      <Input
        id={id}
        value={value || ""}
        onChange={(e) => onChange(f.type === "number" ? e.target.value.replace(/[^0-9.]/g, "") : e.target.value)}
        aria-invalid={invalid}
        className="h-11"
        {...props}
      />
    );
  }

  return (
    <Field data-invalid={invalid}>
      {labelEl}
      {control}
      {has(hintKey) && <FieldDescription>{t(hintKey)}</FieldDescription>}
      {errText && <FieldError>{errText}</FieldError>}
    </Field>
  );
}

/* ---------- documents ---------- */

function SelfieTips() {
  return (
    <div className="grid gap-3 rounded-xl bg-muted/60 p-4 text-sm sm:grid-cols-3">
      {["tip1", "tip2", "tip3"].map((k) => (
        <div key={k} className="flex items-start gap-2">
          <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{t(`app.selfie.${k}`)}</span>
        </div>
      ))}
    </div>
  );
}

function formatBytes(n) {
  if (!n) return "";
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function DocUpload({ type, uid, doc, optional, error, onDocuments }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [drag, setDrag] = useState(false);
  const spec = DOCS[type];
  const DocIcon = type === "selfie" ? Camera : type.startsWith("id_") ? IdCard : FileText;

  const handle = async (file) => {
    if (!file) return;
    setProblem("");
    const okType = ACCEPT.split(",").includes(file.type) || /\.(heic|heif)$/i.test(file.name);
    if (!okType) return setProblem(t("app.doc.badType"));
    if (spec.image && file.type === "application/pdf") return setProblem(t("app.doc.photoOnly"));
    if (file.size > MAX_BYTES) return setProblem(t("app.doc.tooBig"));
    if (!uid) return setProblem(t("app.saveFailed"));

    setBusy(true);
    try {
      let blob = file;
      let mime = file.type || "image/heic";
      let ext = (file.name.split(".").pop() || "bin").toLowerCase();
      // Keep photos readable but light: ≤2400px JPEG. HEIC (which most
      // browsers can't decode) and PDFs go up as they are.
      if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
        try {
          blob = await downscaleToBlob(file, 2400);
          mime = "image/jpeg";
          ext = "jpg";
        } catch {
          blob = file;
        }
      }
      const path = `${uid}/${type}-${Date.now()}.${ext}`;
      const { error: upErr } = await getSupabase().storage.from("kyc").upload(path, blob, { contentType: mime, upsert: false });
      if (upErr) throw upErr;
      const r = await api("POST", { action: "addDocument", document: { type, path, name: file.name, mime, size: blob.size } });
      if (!r.ok) throw new Error(r.error);
      onDocuments(r.documents);
    } catch (e) {
      console.error("[kyc upload]", e?.message);
      setProblem(t("app.doc.failed"));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async () => {
    setBusy(true);
    const r = await api("POST", { action: "removeDocument", id: doc.id });
    setBusy(false);
    if (r.ok) onDocuments(r.documents);
  };

  const isImage = doc && /^image\/(jpeg|png|webp)/.test(doc.mime) && doc.url;
  const message = problem || (error ? t(`app.err.${error}`) : "");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">
          {t(`app.doc.${type}`)}
          {optional && <span className="ml-1 font-normal text-muted-foreground">{t("app.optional")}</span>}
        </span>
      </div>
      <input
        ref={inputRef}
        id={`f-${type}`}
        type="file"
        accept={spec.image ? "image/*" : ACCEPT}
        capture={spec.capture}
        className="sr-only"
        onChange={(e) => handle(e.target.files?.[0])}
      />
      {doc ? (
        <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
            {isImage ? <img src={doc.url} alt="" className="size-full object-cover" /> : <FileText className="size-7 text-muted-foreground" />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-primary">
              <CircleCheck className="size-4" /> {t("app.doc.uploaded")}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {doc.name} · {formatBytes(doc.size)}
            </span>
          </div>
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
              {busy ? <Spinner /> : t("app.doc.replace")}
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={remove}>
              {t("avatar.remove")}
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            handle(e.dataTransfer.files?.[0]);
          }}
          aria-invalid={!!message || undefined}
          className={`flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
            drag ? "border-primary bg-primary/5" : message ? "border-destructive/60 bg-destructive/5" : "border-border bg-card hover:border-primary/50 hover:bg-muted/40"
          }`}
        >
          {busy ? (
            <>
              <Spinner className="size-6 text-primary" />
              <span className="text-sm text-muted-foreground">{t("app.doc.uploading")}</span>
            </>
          ) : (
            <>
              <span className="grid size-11 place-items-center rounded-full bg-accent text-accent-foreground">
                <DocIcon className="size-5" />
              </span>
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <Upload className="size-4" />
                {type === "selfie" ? t("app.doc.takeSelfie") : t("app.doc.choose")}
              </span>
              <span className="text-xs text-muted-foreground">{t(`app.doc.${type}Hint`)}</span>
            </>
          )}
        </button>
      )}
      {message && <p className="text-sm text-destructive">{message}</p>}
    </div>
  );
}

/* ---------- PIN ---------- */

function SecurityStep({ app, onUpdate, onBack, onNext }) {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const alreadySet = !!app.data.pinSet;

  const submit = async (e) => {
    e.preventDefault();
    if (alreadySet && !pin && !confirm) return onNext();
    if (!/^\d{4}$/.test(pin)) return setError(t("signup.errPin"));
    if (pin !== confirm) return setError(t("signup.errPinMatch"));
    setBusy(true);
    const r = await api("POST", { action: "setPin", pin });
    setBusy(false);
    if (!r.ok) return setError(r.error === "weakPin" ? t("app.pinWeak") : r.error || t("app.saveFailed"));
    onUpdate({ data: r.data });
    onNext();
  };

  const pinInput = (id, value, set, label) => (
    <Field data-invalid={!!error || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          set(e.target.value.replace(/[^0-9]/g, "").slice(0, 4));
          setError("");
        }}
        placeholder="••••"
        className="tabular h-12 text-center text-lg tracking-[0.6em]"
      />
    </Field>
  );

  return (
    <form onSubmit={submit} noValidate>
      <CardContent className="flex flex-col gap-6 py-6">
        {alreadySet && (
          <Alert>
            <Fingerprint />
            <AlertTitle>{t("app.pinIsSet")}</AlertTitle>
            <AlertDescription>{t("app.pinIsSetBody")}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          {pinInput("pin", pin, setPin, alreadySet ? t("app.newPin") : t("signup.choosePin"))}
          {pinInput("pinConfirm", confirm, setConfirm, t("signup.confirmPin"))}
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
          {["pinTip1", "pinTip2", "pinTip3"].map((k) => (
            <li key={k} className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              {t(`app.${k}`)}
            </li>
          ))}
        </ul>
      </CardContent>
      <StepFooter onBack={onBack} busy={busy} type="submit" />
    </form>
  );
}

/* ---------- review & submit ---------- */

function displayValue(f, v, locale) {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return "—";
  if (f.type === "country") return countryName(v, locale);
  if (f.type === "select" || f.type === "radio") return t(`app.opt.${f.options}.${v}`);
  if (f.type === "multi") return v.map((o) => t(`app.opt.${f.options}.${o}`)).join(", ");
  if (f.type === "date") {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  }
  if (f.type === "number") return `${v}%`;
  return String(v);
}

function ReviewStep({ app, steps, corporate, onUpdate, onBack, onEdit, onSubmitted }) {
  const locale = getLanguage();
  const [decl, setDecl] = useState({
    declAccurate: !!app.data.declAccurate,
    declConsent: !!app.data.declConsent,
    declTerms: !!app.data.declTerms,
  });
  const [signature, setSignature] = useState(app.data.signature || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const incomplete = steps.filter((s) =>
    s.id === "security" ? !app.data.pinSet : !s.custom && Object.keys(validateStep(s, app.data, app.documents)).length > 0
  );
  const ready = incomplete.length === 0 && decl.declAccurate && decl.declConsent && decl.declTerms && signature.trim().length >= 3;

  const submit = async () => {
    setBusy(true);
    setError("");
    const r = await api("POST", { action: "submit", data: { ...decl, signature: signature.trim() } });
    setBusy(false);
    if (!r.ok) {
      setError(r.error === "incomplete" ? t("app.incomplete") : r.error === "declarations" ? t("app.needDecl") : r.error === "pin" ? t("app.needPin") : r.error || t("app.saveFailed"));
      return;
    }
    onUpdate({ stage: "submitted" });
    await onSubmitted?.();
  };

  return (
    <>
      <CardContent className="flex flex-col gap-6 py-6">
        {incomplete.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>{t("app.stillMissing")}</AlertTitle>
            <AlertDescription className="flex flex-wrap gap-2 pt-1">
              {incomplete.map((s) => (
                <Button key={s.id} size="sm" variant="outline" onClick={() => onEdit(s.id)}>
                  {t(`app.step.${s.id}.title`)}
                </Button>
              ))}
            </AlertDescription>
          </Alert>
        )}

        {steps
          .filter((s) => !s.custom)
          .map((s) => {
            const fields = (s.fields || []).filter((f) => isShown(f, app.data));
            const docs = (s.docs || []).filter((d) => isShown(d, app.data));
            return (
              <section key={s.id} className="rounded-xl border">
                <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                  <h2 className="text-sm font-semibold">{t(`app.step.${s.id}.title`)}</h2>
                  <Button variant="link" size="sm" className="h-auto p-0" onClick={() => onEdit(s.id)}>
                    {t("common.edit")}
                  </Button>
                </div>
                <dl className="grid gap-x-6 gap-y-3 px-4 py-3 text-sm sm:grid-cols-2">
                  {fields.map((f) => (
                    <div key={f.k} className={`flex flex-col ${f.type === "textarea" || f.type === "multi" ? "sm:col-span-2" : ""}`}>
                      <dt className="text-xs text-muted-foreground">{fieldLabel(f.k, corporate)}</dt>
                      <dd className="font-medium wrap-break-word">{displayValue(f, app.data[f.k], locale)}</dd>
                    </div>
                  ))}
                  {docs.map((d) => {
                    const doc = app.documents.find((x) => x.type === d.type);
                    return (
                      <div key={d.type} className="flex flex-col">
                        <dt className="text-xs text-muted-foreground">{t(`app.doc.${d.type}`)}</dt>
                        <dd className={`flex items-center gap-1.5 font-medium ${doc ? "text-primary" : "text-muted-foreground"}`}>
                          {doc ? <CircleCheck className="size-4" /> : null}
                          {doc ? t("app.doc.uploaded") : "—"}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
            );
          })}

        <section className="rounded-xl border px-4 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t("app.step.security.title")}</h2>
            <span className={`flex items-center gap-1.5 text-sm font-medium ${app.data.pinSet ? "text-primary" : "text-muted-foreground"}`}>
              {app.data.pinSet ? <CircleCheck className="size-4" /> : null}
              {app.data.pinSet ? t("app.pinSetShort") : "—"}
            </span>
          </div>
        </section>

        <FieldSet>
          <FieldLegend>{t("app.declarations")}</FieldLegend>
          <FieldGroup className="gap-3">
            {["declAccurate", "declConsent", "declTerms"].map((k) => (
              <Field key={k} orientation="horizontal" className="rounded-lg border bg-muted/40 p-3.5">
                <Checkbox id={k} checked={decl[k]} onCheckedChange={(v) => setDecl((d) => ({ ...d, [k]: !!v }))} />
                <FieldLabel htmlFor={k} className="text-sm leading-relaxed font-normal">
                  {t(`app.${k}${corporate && has(`app.${k}Corp`) ? "Corp" : ""}`)}
                </FieldLabel>
              </Field>
            ))}
          </FieldGroup>
        </FieldSet>

        <Field>
          <FieldLabel htmlFor="signature">{t("app.signature")}</FieldLabel>
          <Input
            id="signature"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            placeholder={t("app.signaturePh")}
            className="h-12 font-serif text-xl italic"
            autoComplete="name"
          />
          <FieldDescription>
            {tRich("app.signatureHint", {
              date: <span className="font-medium text-foreground">{new Date().toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" })}</span>,
            })}
          </FieldDescription>
        </Field>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
      <StepFooter onBack={onBack} busy={busy} disabled={!ready} onNext={submit} nextLabel={app.stage === "info_requested" ? t("app.resubmit") : t("app.submit")} />
    </>
  );
}

