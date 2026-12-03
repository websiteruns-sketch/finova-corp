"use client";

import { useState } from "react";
import { CircleCheck, ExternalLink, FileText } from "lucide-react";
import { stepsFor, isShown, countryName } from "@/lib/application";
import { t } from "@/lib/i18n";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

// Support's view of a member's account application: every answer, the
// uploaded identity documents (short-lived private links) and the decision.

const STAGE = {
  in_progress: { label: "Applicant is still filling it in", variant: "outline" },
  info_requested: { label: "Waiting on the applicant's changes", variant: "outline" },
  submitted: { label: "Submitted — ready for review", variant: "default" },
  complete: { label: "Reviewed", variant: "secondary" },
};

function show(f, v) {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return "—";
  if (f.type === "country") return `${countryName(v, "en-US")} (${v})`;
  if (f.type === "select" || f.type === "radio") return t(`app.opt.${f.options}.${v}`);
  if (f.type === "multi") return v.map((o) => t(`app.opt.${f.options}.${o}`)).join(", ");
  if (f.type === "number") return `${v}%`;
  return String(v);
}

export function ApplicationReview({ user, call }) {
  const app = user.application;
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  if (!app) return null;
  const stage = user.applicationStage;
  const steps = stepsFor(app.accountType).filter((s) => !s.custom);
  const pending = user.status === "pending";
  const d = app.data || {};

  const run = async (action, payload) => {
    setBusy(action);
    setError("");
    const r = await call(action, payload);
    setBusy("");
    if (!r?.ok) setError(r?.error || "Something went wrong");
    else {
      setAsking(false);
      setNote("");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">Account application (KYC)</CardTitle>
        <CardDescription>
          {app.accountType === "corporate" ? "Corporate" : "Personal"} ·{" "}
          {app.submittedAt ? `submitted ${new Date(app.submittedAt).toLocaleString()}` : "not submitted yet"}
          {d.signature ? ` · signed "${d.signature}"` : ""}
        </CardDescription>
        <CardAction>
          <Badge variant={STAGE[stage]?.variant || "outline"}>{STAGE[stage]?.label || stage}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {app.reviewNote && stage === "info_requested" && (
          <Alert>
            <AlertTitle>Changes requested</AlertTitle>
            <AlertDescription className="whitespace-pre-wrap">{app.reviewNote}</AlertDescription>
          </Alert>
        )}

        {/* documents first — they're what a reviewer checks most */}
        <div>
          <p className="mb-2 text-sm font-semibold">Documents</p>
          {app.documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {app.documents.map((doc) => {
                const image = /^image\/(jpeg|png|webp)/.test(doc.mime);
                return (
                  <a
                    key={doc.id}
                    href={doc.url || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/50"
                  >
                    <div className="grid aspect-[4/3] place-items-center overflow-hidden bg-muted">
                      {image && doc.url ? (
                        <img src={doc.url} alt={t(`app.doc.${doc.type}`)} className="size-full object-cover" />
                      ) : (
                        <FileText className="size-10 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{t(`app.doc.${doc.type}`)}</p>
                        <p className="truncate text-xs text-muted-foreground">{doc.name}</p>
                      </div>
                      <ExternalLink className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                    </div>
                  </a>
                );
              })}
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Document links expire after 30 minutes — reload the page for fresh ones.</p>
        </div>

        {steps.map((s) => {
          const fields = (s.fields || []).filter((f) => isShown(f, d));
          if (!fields.length) return null;
          return (
            <section key={s.id} className="rounded-xl border">
              <p className="border-b px-4 py-2.5 text-sm font-semibold">{t(`app.step.${s.id}.title`)}</p>
              <dl className="grid gap-x-6 gap-y-2.5 px-4 py-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {fields.map((f) => (
                  <div key={f.k} className={f.type === "textarea" || f.type === "multi" ? "sm:col-span-2 lg:col-span-3" : ""}>
                    <dt className="text-xs text-muted-foreground">{t(`app.f.${f.k}`)}</dt>
                    <dd className={`font-medium wrap-break-word ${(f.k === "pep" || f.k === "usPerson") && d[f.k] === "yes" ? "text-amber-600" : ""}`}>
                      {show(f, d[f.k])}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            {d.pinSet ? <CircleCheck className="size-3.5 text-primary" /> : null} PIN {d.pinSet ? "set" : "not set"}
          </span>
          <span>Declarations: {d.declAccurate && d.declConsent && d.declTerms ? "all accepted" : "not accepted"}</span>
        </div>

        {asking && (
          <div className="flex flex-col gap-2">
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="e.g. The photo of your passport is blurry — please upload a clearer one."
            />
            <p className="text-xs text-muted-foreground">The applicant sees this note, gets an email, and can edit and resubmit.</p>
          </div>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
      {pending && (
        <CardFooter className="flex-wrap justify-end gap-2">
          {asking ? (
            <>
              <Button variant="ghost" onClick={() => setAsking(false)}>
                Cancel
              </Button>
              <Button disabled={!note.trim() || !!busy} onClick={() => run("requestChanges", { note })}>
                Send to applicant
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="destructive"
                disabled={!!busy}
                onClick={() => run("suspendUser", { reason: "your application not meeting our approval criteria" })}
              >
                Reject
              </Button>
              <Button variant="outline" disabled={!!busy} onClick={() => setAsking(true)}>
                Request changes
              </Button>
              <Button disabled={!!busy} onClick={() => run("approveUser")}>
                Approve account
              </Button>
            </>
          )}
        </CardFooter>
      )}
    </Card>
  );
}
