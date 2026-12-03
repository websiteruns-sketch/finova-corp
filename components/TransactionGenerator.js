"use client";

import { useMemo, useState } from "react";
import { Icon } from "./icons";
import {
  CREDIT_CATEGORIES,
  DEBIT_CATEGORIES,
  MIX_PRESETS,
  generateTransactions,
  summarize,
} from "@/lib/txGenerator";
import { formatMoney, maskNumber } from "@/lib/format";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const DAY = 86_400_000;
const ymd = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const DATE_PRESETS = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
  { label: "1 year", days: 365 },
];
const CARD_SHARES = [
  { value: "0.3", label: "Some purchases (≈30%)" },
  { value: "0.6", label: "Most purchases (≈60%)" },
  { value: "1", label: "Every eligible purchase" },
];
const DEFAULT_DEBITS = ["Gas", "Food", "Groceries", "Charity", "Shopping", "Bills"];
const DEFAULT_CREDITS = ["Income", "Transfer", "Refund"];

// Admin tool: generate a batch of realistic transactions for one member,
// review/edit them, then post them all (balance + card spend update).
export function TransactionGenerator({ user, call }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("settings"); // settings | preview
  const [accountId, setAccountId] = useState(user.accounts[0]?.id || "");
  const [count, setCount] = useState("12");
  const [mix, setMix] = useState("debit");
  const [debitCats, setDebitCats] = useState(DEFAULT_DEBITS);
  const [creditCats, setCreditCats] = useState(DEFAULT_CREDITS);
  const [from, setFrom] = useState(ymd(Date.now() - 30 * DAY));
  const [to, setTo] = useState(ymd(Date.now()));
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [cardIds, setCardIds] = useState([]);
  const [cardShare, setCardShare] = useState("0.6");
  const [notifyMember, setNotifyMember] = useState(true);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");

  const account = user.accounts.find((a) => a.id === accountId) || user.accounts[0];
  const accountCards = useMemo(() => user.cards.filter((c) => c.accountId === account?.id), [user.cards, account?.id]);
  const creditShare = MIX_PRESETS.find((m) => m.id === mix)?.credit ?? 0.2;
  const totals = summarize(rows);
  const cur = account?.currency || "USD";

  const settingsError = (() => {
    const n = Number(count);
    if (!account) return "This member has no account.";
    if (!(n >= 1 && n <= 500)) return "Choose between 1 and 500 transactions.";
    if (!debitCats.length && !creditCats.length) return "Pick at least one category.";
    if (!from || !to) return "Choose a date range.";
    if (minAmount || maxAmount) {
      if (!(Number(minAmount) > 0) || !(Number(maxAmount) >= Number(minAmount)))
        return "Amount range: enter a minimum above 0 and a maximum at least as large.";
    }
    return "";
  })();

  const generate = () => {
    if (settingsError) {
      setError(settingsError);
      return;
    }
    setError("");
    setRows(
      generateTransactions({
        count: Number(count),
        creditShare,
        debitCats,
        creditCats,
        from,
        to,
        minAmount: minAmount || undefined,
        maxAmount: maxAmount || undefined,
        cardIds,
        cardShare: Number(cardShare),
      }).map((r) => ({ ...r, amount: r.amount.toFixed(2) })) // show cents, keep editable as text
    );
    setStep("preview");
  };

  const updateRow = (id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeRow = (id) => setRows((rs) => rs.filter((r) => r.id !== id));

  const post = async () => {
    const bad = rows.findIndex((r) => !(Number(r.amount) > 0) || !String(r.title).trim());
    if (bad >= 0) {
      setError(`Row ${bad + 1} needs a description and an amount above 0.`);
      return;
    }
    setBusy(true);
    setError("");
    const res = await call("addTransactionsBulk", {
      accountId: account.id,
      notifyMember,
      items: rows.map(({ dir, title, category, method, amount, cardId, date }) => ({
        dir,
        title,
        category,
        method,
        amount: Number(amount),
        cardId,
        date,
      })),
    });
    setBusy(false);
    if (!res?.ok) {
      setError(res?.error || "Could not post the transactions.");
      return;
    }
    setDone(`${res.count} transactions posted · new balance ${formatMoney(res.balance, cur)}`);
    setRows([]);
    setStep("settings");
    setOpen(false);
    setTimeout(() => setDone(""), 4000);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          onClick={() => {
            setStep("settings");
            setError("");
            setOpen(true);
          }}
          disabled={!user.accounts.length}
        >
          <Icon.Bolt data-icon="inline-start" /> Generate transactions
        </Button>
        {done && <span className="text-sm font-medium text-primary">{done}</span>}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Generate transactions</DialogTitle>
            <DialogDescription>
              {step === "settings"
                ? "Build a batch of realistic transactions, review them, then post them to the account."
                : "Edit or remove rows, then post. Balances and card spend update when you post."}
            </DialogDescription>
          </DialogHeader>

          {step === "settings" ? (
            <FieldGroup className="gap-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                <Field>
                  <FieldLabel htmlFor="gen-account">Account</FieldLabel>
                  <NativeSelect
                    id="gen-account"
                    className="w-full"
                    value={account?.id}
                    onChange={(e) => {
                      setAccountId(e.target.value);
                      setCardIds([]);
                    }}
                  >
                    {user.accounts.map((a) => (
                      <NativeSelectOption key={a.id} value={a.id}>
                        {a.label} · {a.currency} · {formatMoney(a.balance, a.currency)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="gen-count">How many</FieldLabel>
                  <Input
                    id="gen-count"
                    type="number"
                    min={1}
                    max={500}
                    value={count}
                    onChange={(e) => setCount(e.target.value.replace(/[^0-9]/g, ""))}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[10, 12, 15, 25, 50].map((n) => (
                  <Button key={n} size="xs" variant={String(n) === count ? "secondary" : "ghost"} onClick={() => setCount(String(n))}>
                    {n}
                  </Button>
                ))}
              </div>

              <FieldSet>
                <FieldLegend variant="label">Mix</FieldLegend>
                <ToggleGroup value={[mix]} onValueChange={(v) => v.length && setMix(v[0])} variant="outline" spacing={2} className="flex-wrap">
                  {MIX_PRESETS.map((m) => (
                    <ToggleGroupItem key={m.id} value={m.id}>
                      {m.label}
                      <span className="opacity-70">· {Math.round((1 - m.credit) * 100)}% out</span>
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Spending categories (money out)</FieldLegend>
                <ToggleGroup multiple value={debitCats} onValueChange={setDebitCats} variant="outline" size="sm" spacing={1.5} className="flex-wrap">
                  {Object.entries(DEBIT_CATEGORIES).map(([k, c]) => (
                    <ToggleGroupItem key={k} value={k}>
                      {c.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Income categories (money in)</FieldLegend>
                <ToggleGroup multiple value={creditCats} onValueChange={setCreditCats} variant="outline" size="sm" spacing={1.5} className="flex-wrap">
                  {Object.entries(CREDIT_CATEGORIES).map(([k, c]) => (
                    <ToggleGroupItem key={k} value={k}>
                      {c.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Date range</FieldLegend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="gen-from" className="text-xs text-muted-foreground">From</FieldLabel>
                    <Input id="gen-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="gen-to" className="text-xs text-muted-foreground">To</FieldLabel>
                    <Input id="gen-to" type="date" value={to} min={from} max={ymd(Date.now())} onChange={(e) => setTo(e.target.value)} />
                  </Field>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DATE_PRESETS.map((p) => (
                    <Button
                      key={p.label}
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        setFrom(ymd(Date.now() - p.days * DAY));
                        setTo(ymd(Date.now()));
                      }}
                    >
                      Last {p.label}
                    </Button>
                  ))}
                </div>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Amount range (optional)</FieldLegend>
                <div className="grid grid-cols-2 gap-3">
                  <Input aria-label="Minimum amount" inputMode="decimal" placeholder="Min" value={minAmount} onChange={(e) => setMinAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
                  <Input aria-label="Maximum amount" inputMode="decimal" placeholder="Max" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
                </div>
                <FieldDescription>Leave blank for realistic amounts per category (e.g. gas $28–95, groceries $35–260).</FieldDescription>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Card payments</FieldLegend>
                {accountCards.length === 0 ? (
                  <FieldDescription>This account has no cards — purchases will post as account payments.</FieldDescription>
                ) : (
                  <>
                    <div className="flex flex-col gap-2">
                      {accountCards.map((c) => (
                        <Field key={c.id} orientation="horizontal">
                          <Checkbox
                            id={`gen-card-${c.id}`}
                            checked={cardIds.includes(c.id)}
                            onCheckedChange={(v) => setCardIds((ids) => (v ? [...ids, c.id] : ids.filter((x) => x !== c.id)))}
                          />
                          <FieldLabel htmlFor={`gen-card-${c.id}`} className="font-normal">
                            {c.label} · {c.network.toUpperCase()} {maskNumber(c.number)}
                            {c.frozen && <Badge variant="outline">Frozen</Badge>}
                          </FieldLabel>
                        </Field>
                      ))}
                    </div>
                    {cardIds.length > 0 && (
                      <NativeSelect aria-label="How many purchases use a card" className="w-full sm:w-72" value={cardShare} onChange={(e) => setCardShare(e.target.value)}>
                        {CARD_SHARES.map((o) => (
                          <NativeSelectOption key={o.value} value={o.value}>
                            {o.label}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    )}
                  </>
                )}
              </FieldSet>

              {error && <FieldError>{error}</FieldError>}
            </FieldGroup>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Transactions" value={totals.count} />
                <Stat label="Money in" value={`+${formatMoney(totals.credit, cur)}`} tone="text-primary" />
                <Stat label="Money out" value={`−${formatMoney(totals.debit, cur)}`} />
                <Stat label="New balance" value={formatMoney(Number(account.balance) + totals.net, cur)} tone={Number(account.balance) + totals.net < 0 ? "text-destructive" : ""} />
              </div>

              {Number(account.balance) + totals.net < 0 && (
                <Alert variant="destructive">
                  <AlertDescription>Posting these would take {account.label} below zero.</AlertDescription>
                </Alert>
              )}

              <div className="max-h-[46dvh] overflow-y-auto rounded-lg border">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-popover">
                    <TableRow>
                      <TableHead className="w-[132px]">Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="hidden sm:table-cell">Category</TableHead>
                      <TableHead className="w-[120px] text-right">Amount</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <Input
                            type="date"
                            aria-label="Date"
                            className="h-8 px-2 text-xs"
                            value={ymd(r.date)}
                            max={ymd(Date.now())}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              const old = new Date(r.date);
                              const [y, m, d] = e.target.value.split("-").map(Number);
                              const next = new Date(old);
                              next.setFullYear(y, m - 1, d);
                              updateRow(r.id, { date: next.toISOString() });
                            }}
                          />
                        </TableCell>
                        <TableCell className="min-w-[180px]">
                          <Input aria-label="Description" className="h-8" value={r.title} onChange={(e) => updateRow(r.id, { title: e.target.value })} />
                          <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                            {r.method}
                            {r.cardId && <> · {maskNumber(accountCards.find((c) => c.id === r.cardId)?.number || "")}</>}
                          </span>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant={r.dir === "credit" ? "secondary" : "outline"}>
                            {(DEBIT_CATEGORIES[r.category] || CREDIT_CATEGORIES[r.category])?.label || r.category}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <span className={`text-sm font-semibold ${r.dir === "credit" ? "text-primary" : ""}`}>
                              {r.dir === "credit" ? "+" : "−"}
                            </span>
                            <Input
                              aria-label="Amount"
                              inputMode="decimal"
                              className="tabular h-8 w-24 text-right"
                              value={r.amount}
                              onChange={(e) => updateRow(r.id, { amount: e.target.value.replace(/[^0-9.]/g, "") })}
                            />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${r.title}`} onClick={() => removeRow(r.id)}>
                            <Icon.Close />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <Field orientation="horizontal">
                <Checkbox id="gen-notify" checked={notifyMember} onCheckedChange={(v) => setNotifyMember(!!v)} />
                <FieldLabel htmlFor="gen-notify" className="font-normal">
                  Send the member one in-app notification summarising the batch
                </FieldLabel>
              </Field>

              {error && <FieldError>{error}</FieldError>}
            </div>
          )}

          <DialogFooter>
            {step === "settings" ? (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={generate}>
                  <Icon.Bolt data-icon="inline-start" /> Generate preview
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setStep("settings")} disabled={busy}>
                  <Icon.ArrowLeft data-icon="inline-start" /> Settings
                </Button>
                <Button variant="outline" onClick={generate} disabled={busy}>
                  Regenerate
                </Button>
                <Button onClick={post} disabled={busy || rows.length === 0}>
                  {busy && <Spinner data-icon="inline-start" />}
                  Post {rows.length} transaction{rows.length === 1 ? "" : "s"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({ label, value, tone = "" }) {
  return (
    <div className="rounded-lg border bg-muted/40 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`tabular text-sm font-semibold ${tone}`}>{value}</p>
    </div>
  );
}
