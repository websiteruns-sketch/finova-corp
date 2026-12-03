"use client";

import { useState } from "react";
import Link from "next/link";
import { Avatar } from "./Brand";
import { Icon } from "./icons";
import { formatMoney, formatDate, formatTime, relativeTime, toDateTimeLocal } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

/* ---------- Transactions ---------- */

export const PENDING_STATUSES = ["pending", "processing"];
export const isPending = (tx) => PENDING_STATUSES.includes(tx.status);

// Quick jumps for the backdater. Each keeps the current time of day.
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};
export const DATE_PRESETS = [
  { label: "Now", value: () => new Date() },
  { label: "Yesterday", value: () => daysAgo(1) },
  { label: "1w ago", value: () => daysAgo(7) },
  { label: "1m ago", value: () => daysAgo(30) },
];

const TX_STATUS = {
  pending: { label: "Pending", variant: "outline" },
  processing: { label: "Processing", variant: "outline" },
  completed: { label: "Completed", variant: "secondary" },
  rejected: { label: "Declined", variant: "destructive" },
};

export function TxStatusPill({ status }) {
  const s = TX_STATUS[status] || { label: status, variant: "outline" };
  return (
    <Badge variant={s.variant} className="shrink-0">
      {s.label}
    </Badge>
  );
}

// One transaction with its approve/decline controls. `showUser` adds the member
// (used on the platform-wide list, omitted on a single member's page).
export function TransactionReviewRow({ tx, onDecide, onDate, showUser = false }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [dating, setDating] = useState(false);
  const [when, setWhen] = useState(() => toDateTimeLocal(tx.date));
  const [busy, setBusy] = useState(false);
  const credit = tx.dir === "credit";
  const pending = isPending(tx);

  const decide = async (approve) => {
    setBusy(true);
    await onDecide(approve, reason.trim() || undefined);
    setBusy(false);
    setDeclining(false);
    setReason("");
  };

  const saveDate = async () => {
    if (!when) return;
    setBusy(true);
    await onDate(new Date(when).toISOString());
    setBusy(false);
    setDating(false);
  };

  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {showUser && tx.user && (
            <Link href={`/admin/${tx.userId}`} className="flex min-w-0 items-center gap-2">
              <Avatar name={tx.user.name || tx.user.email} src={tx.user.avatar} size={34} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">{tx.user.name || "—"}</span>
                <span className="truncate text-xs text-muted-foreground">{tx.user.email}</span>
              </span>
            </Link>
          )}

          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">{tx.title}</span>
            <span className="truncate text-xs text-muted-foreground">
              {tx.method || "Internal"}
              {tx.account ? ` · ${tx.account.label}` : ""} · {formatDate(tx.date)}, {formatTime(tx.date)}
              {tx.payee?.accountNumber ? ` · ${tx.payee.accountNumber}` : ""}
            </span>
          </div>

          <span className={`tabular shrink-0 text-sm font-semibold ${credit ? "text-primary" : ""}`}>
            {credit ? "+" : "−"}
            {formatMoney(tx.amount, tx.currency)}
          </span>
          <TxStatusPill status={tx.status} />

          {!declining && !dating && (
            <div className="flex shrink-0 gap-2">
              {pending && (
                <>
                  <Button size="sm" onClick={() => decide(true)} disabled={busy}>
                    Approve
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => setDeclining(true)} disabled={busy}>
                    Decline
                  </Button>
                </>
              )}
              {onDate && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setWhen(toDateTimeLocal(tx.date));
                    setDating(true);
                  }}
                  disabled={busy}
                  title="Move this transaction to a different date"
                >
                  <Icon.Clock data-icon="inline-start" /> Date
                </Button>
              )}
            </div>
          )}
        </div>

        {dating && (
          <>
            <Separator />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Move to</span>
              <Input
                autoFocus
                type="datetime-local"
                aria-label="New date and time"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="w-auto"
              />
              {DATE_PRESETS.map((p) => (
                <Button key={p.label} size="sm" variant="secondary" onClick={() => setWhen(toDateTimeLocal(p.value()))}>
                  {p.label}
                </Button>
              ))}
              <Button size="sm" onClick={saveDate} disabled={busy || !when}>
                {busy && <Spinner data-icon="inline-start" />}
                {busy ? "Saving…" : "Save date"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDating(false)}>
                Cancel
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Currently {formatDate(tx.date)} at {formatTime(tx.date)}. Only the date moves — the amount and the balance
              stay as they are, and the list re-sorts itself.
            </p>
          </>
        )}

        {declining && (
          <>
            <Separator />
            <div className="flex flex-wrap items-center gap-2">
              <Input
                autoFocus
                aria-label="Decline reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason shown to the member (optional)"
                className="min-w-[180px] flex-1"
              />
              <Button size="sm" variant="destructive" onClick={() => decide(false)} disabled={busy}>
                {busy && <Spinner data-icon="inline-start" />}
                {busy ? "Declining…" : "Confirm decline"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDeclining(false);
                  setReason("");
                }}
              >
                Cancel
              </Button>
            </div>
          </>
        )}

        {pending && tx.dir === "debit" && (
          <p className="text-[11px] text-muted-foreground">
            {formatMoney(tx.amount, tx.currency)} is on hold — approving debits the balance, declining returns it.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Activity trail ---------- */

const ACTIVITY_STATUS = {
  success: { tint: "bg-primary/10 text-primary", variant: "secondary" },
  pending: { tint: "bg-accent text-accent-foreground", variant: "outline" },
  failed: { tint: "bg-destructive/10 text-destructive", variant: "destructive" },
  blocked: { tint: "bg-destructive/10 text-destructive", variant: "destructive" },
  info: { tint: "bg-muted text-muted-foreground", variant: "outline" },
};

const ACTIVITY_ICON = {
  auth: Icon.Lock,
  transfer: Icon.Send,
  withdrawal: Icon.Globe,
  request: Icon.Receive,
  card: Icon.Card,
  security: Icon.Shield,
  profile: Icon.User,
};

// Everything the member did, including attempts that never became a
// transaction — tried to send money, hit a suspension, mistyped their PIN.
export function ActivityList({ items = [], emptyText = "No activity recorded yet." }) {
  if (items.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyDescription>{emptyText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <ol className="flex flex-col">
      {items.map((a) => {
        const Ico = ACTIVITY_ICON[a.kind] || Icon.Clock;
        const st = ACTIVITY_STATUS[a.status] || ACTIVITY_STATUS.info;
        return (
          <li key={a.id} className="flex items-start gap-3 border-b py-3 last:border-b-0">
            <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${st.tint}`}>
              <Ico className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2">
                <p className="text-sm font-semibold">{a.title}</p>
                {a.amount != null && (
                  <span className="tabular text-sm font-semibold text-muted-foreground">
                    {formatMoney(a.amount, a.currency || "USD")}
                  </span>
                )}
                {a.status !== "info" && (
                  <Badge variant={st.variant} className="h-4 px-1.5 text-[10px] capitalize">
                    {a.status}
                  </Badge>
                )}
              </div>
              {a.detail && <p className="mt-0.5 text-xs wrap-break-word text-muted-foreground">{a.detail}</p>}
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {relativeTime(a.date)} · {formatTime(a.date)}
                {a.method ? ` · ${a.method}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
