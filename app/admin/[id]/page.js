"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AdminGate, AdminCard, AdminField } from "@/components/AdminGate";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { FieldDescription, FieldError, FieldGroup } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/Brand";
import { AvatarUpload } from "@/components/AvatarUpload";
import { Composer, MessageContent } from "@/components/Chat";
import { TransactionGenerator } from "@/components/TransactionGenerator";
import { ApplicationReview } from "@/components/admin/ApplicationReview";
import { ActivityList, TransactionReviewRow, isPending, DATE_PRESETS } from "@/components/AdminReview";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Icon } from "@/components/icons";
import { adminApi } from "@/lib/adminApi";
import { FRAUD_REASON } from "@/lib/map";
import { formatMoney, formatDate, formatTime, maskNumber, currencySymbol, toDateTimeLocal } from "@/lib/format";
import { LANGUAGES, normalizeLocale } from "@/lib/i18n";

export default function AdminUserPage() {
  return (
    <AdminGate>
      <ManageUser />
    </AdminGate>
  );
}

function ManageUser() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [missing, setMissing] = useState(false);

  const reload = async () => {
    const r = await adminApi("getUser", { userId: id });
    if (r.ok) setUser(r.user);
    else setMissing(true);
  };
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Run an admin action for this user, then refresh.
  const call = async (action, payload = {}) => {
    const r = await adminApi(action, { userId: id, ...payload });
    if (r.ok) await reload();
    return r;
  };

  if (missing) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Member not found</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link href="/admin" />} nativeButton={false} variant="outline">
            <Icon.ArrowLeft data-icon="inline-start" /> Back to members
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  if (!user)
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <Button render={<Link href="/admin" />} nativeButton={false} variant="ghost" size="sm" className="self-start">
        <Icon.ArrowLeft data-icon="inline-start" /> All members
      </Button>

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={user.name || user.email} src={user.avatar} size={56} />
            <div className="flex flex-col">
              <p className="text-lg font-semibold">{user.name || "—"}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={user.status === "active" ? "secondary" : user.status === "pending" ? "outline" : "destructive"}
              className="capitalize"
            >
              {user.status === "pending"
                ? { in_progress: "Applying", info_requested: "Changes requested", submitted: "Ready for review" }[user.applicationStage] ||
                  "Pending review"
                : user.status}
            </Badge>
            {user.status === "pending" ? (
              <>
                <Button size="sm" onClick={() => call("approveUser")}>
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => call("suspendUser", { reason: "your application not meeting our approval criteria" })}
                >
                  Reject
                </Button>
              </>
            ) : user.status === "active" ? (
              <Button size="sm" variant="destructive" onClick={() => call("suspendUser")}>
                Suspend
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => call("reinstateUser")}>
                Reinstate
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <ApplicationReview user={user} call={call} />

      <AccountsCard user={user} call={call} />

      <div className="grid gap-5 lg:grid-cols-2">
        <ProfileCard user={user} call={call} />
        <SecurityCard user={user} call={call} />
        <TransactionCard user={user} call={call} />
        <CardIssueCard user={user} call={call} />
      </div>

      <ControlsCard user={user} call={call} />
      <UserTransactionsCard user={user} call={call} />
      <ActivityCard user={user} />
      <MessagesCard user={user} call={call} />
      <DangerZoneCard user={user} />
    </div>
  );
}

/* ---------- Accounts ---------- */
const CURRENCIES = [
  "USD", "EUR", "GBP", "CAD", "AUD", "JPY",
  "CHF", "BRL", "CNY", "SEK", "NOK", "DKK",
  "SGD", "HKD", "MXN", "INR", "ZAR", "NGN",
  "AED", "TRY", "PLN", "NZD", "KRW",
];
const ACCOUNT_TYPES = ["Checking", "Savings", "Multi-currency", "Business"];

function AccountsCard({ user, call }) {
  const [adding, setAdding] = useState(false);
  return (
    <AdminCard
      title="Accounts & balances"
      desc="Rename accounts, set balances directly, or add and remove accounts."
      action={
        <Button onClick={() => setAdding((v) => !v)} variant={adding ? "secondary" : "default"}>
          <Icon.Plus data-icon="inline-start" /> Add account
        </Button>
      }
    >
      <div className="flex flex-col gap-2">
        {user.accounts.map((a) => (
          <AccountRow key={a.id} acc={a} call={call} canDelete={user.accounts.length > 1} />
        ))}
      </div>
      {adding && (
        <AddAccountForm
          onCancel={() => setAdding(false)}
          onAdd={async (data) => {
            await call("addAccount", data);
            setAdding(false);
          }}
        />
      )}
    </AdminCard>
  );
}

function AccountRow({ acc, call, canDelete }) {
  const [label, setLabel] = useState(acc.label);
  const [val, setVal] = useState(String(acc.balance));
  const [currency, setCurrency] = useState(acc.currency);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setLabel(acc.label);
    setVal(String(acc.balance));
    setCurrency(acc.currency);
  }, [acc.label, acc.balance, acc.currency]);

  const dirty = label.trim() !== acc.label || Number(val) !== acc.balance || currency !== acc.currency;
  const save = async () => {
    const patch = {};
    if (label.trim() && label.trim() !== acc.label) patch.label = label.trim();
    if (currency !== acc.currency) patch.currency = currency;
    if (Object.keys(patch).length) await call("updateAccount", { accountId: acc.id, patch });
    if (Number(val) !== acc.balance) await call("setBalance", { accountId: acc.id, newBalance: val });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };
  const remove = () => call("removeAccount", { accountId: acc.id });

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 px-3 py-2.5">
      <NativeSelect
        size="sm"
        value={currency}
        onChange={(e) => setCurrency(e.target.value)}
        aria-label="Account currency"
        title="Change this account's currency"
      >
        {CURRENCIES.map((c) => (
          <NativeSelectOption key={c}>{c}</NativeSelectOption>
        ))}
      </NativeSelect>
      <Input aria-label="Account name" value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-[120px] flex-1 bg-background font-semibold" />
      <InputGroup className="w-36 bg-background">
        <InputGroupAddon>
          <InputGroupText>{currencySymbol(acc.currency)}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Balance"
          inputMode="decimal"
          value={val}
          onChange={(e) => setVal(e.target.value.replace(/[^0-9.]/g, ""))}
          className="tabular font-semibold"
        />
      </InputGroup>
      <Button onClick={save} disabled={!dirty}>
        {saved ? "Saved ✓" : "Save"}
      </Button>
      {canDelete && (
        <AlertDialog>
          <AlertDialogTrigger
            render={<Button variant="ghost" size="icon" aria-label="Remove account" className="text-destructive hover:bg-destructive/10 hover:text-destructive" />}
          >
            <Icon.Trash />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {acc.label}?</AlertDialogTitle>
              <AlertDialogDescription>Its transactions and cards will be deleted. This cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={remove}>
                Remove account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function AddAccountForm({ onAdd, onCancel }) {
  const [f, setF] = useState({ label: "", currency: "USD", type: "Checking", openingBalance: "" });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <div className="mt-3 rounded-xl border border-dashed border-primary/40 bg-accent/40 p-3">
      <FieldGroup className="grid gap-3 sm:grid-cols-4">
        <AdminField label="Label">
          <Input value={f.label} onChange={(e) => set("label", e.target.value)} placeholder="e.g. EUR Wallet" />
        </AdminField>
        <AdminField label="Currency">
          <NativeSelect className="w-full" value={f.currency} onChange={(e) => set("currency", e.target.value)}>
            {CURRENCIES.map((c) => (
              <NativeSelectOption key={c}>{c}</NativeSelectOption>
            ))}
          </NativeSelect>
        </AdminField>
        <AdminField label="Type">
          <NativeSelect className="w-full" value={f.type} onChange={(e) => set("type", e.target.value)}>
            {ACCOUNT_TYPES.map((t) => (
              <NativeSelectOption key={t}>{t}</NativeSelectOption>
            ))}
          </NativeSelect>
        </AdminField>
        <AdminField label="Opening balance">
          <Input inputMode="decimal" value={f.openingBalance} onChange={(e) => set("openingBalance", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" />
        </AdminField>
      </FieldGroup>
      <div className="mt-3 flex gap-2">
        <Button onClick={() => onAdd(f)}>Add account</Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/* ---------- Profile, picture & login ---------- */
function ProfileCard({ user, call }) {
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email);
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [locale, setLocale] = useState(normalizeLocale(user.prefs?.locale) || "en-US");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!name.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError("Enter a valid name and email.");
      return;
    }
    const payload = { name: name.trim(), email: email.trim().toLowerCase(), avatar: avatar || null, locale };
    if (password.trim()) {
      if (password.trim().length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      payload.password = password.trim();
    }
    setError("");
    const res = await call("updateProfile", payload);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPassword("");
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <AdminCard title="Profile, picture & login" desc="Edit details, photo and sign-in credentials.">
      <AvatarUpload name={name || user.email} value={avatar} onChange={setAvatar} size={56} />
      <FieldGroup className="mt-4 gap-3">
        <AdminField label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </AdminField>
        <AdminField label="Login email">
          <Input value={email} onChange={(e) => setEmail(e.target.value)} />
        </AdminField>
        <AdminField label="Language">
          <NativeSelect className="w-full" value={locale} onChange={(e) => setLocale(e.target.value)}>
            {LANGUAGES.map((l) => (
              <NativeSelectOption key={l.locale} value={l.locale}>
                {l.label} — {l.native}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </AdminField>
        <FieldDescription className="-mt-1 text-xs">
          The language the member app is shown in (translated by Google), unless the member picks another one
          themselves. The admin console stays in English.
        </FieldDescription>
        <AdminField label="Set new password (leave blank to keep current)">
          <InputGroup>
            <InputGroupInput
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete="new-password"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}>
                {showPw ? <Icon.EyeOff /> : <Icon.Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </AdminField>
      </FieldGroup>
      {error && <FieldError className="mt-3">{error}</FieldError>}
      <Button onClick={save} className="mt-4">
        {saved ? "Saved ✓" : "Save changes"}
      </Button>
    </AdminCard>
  );
}

/* ---------- Security / PIN ---------- */
function SecurityCard({ user, call }) {
  const [pin, setPin] = useState("");
  const [done, setDone] = useState(false);
  const save = async () => {
    if (!/^\d{4}$/.test(pin)) return;
    await call("changePin", { pin });
    setDone(true);
    setPin("");
    setTimeout(() => setDone(false), 1600);
  };
  return (
    <AdminCard title="Security" desc="Reset the member's 4-digit app PIN.">
      <p className="mb-3 text-sm text-muted-foreground">
        Current PIN: <span className="tabular font-semibold text-foreground">{user.prefs.pin}</span>
      </p>
      <AdminField label="New 4-digit PIN">
        <Input inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))} placeholder="e.g. 2468" />
      </AdminField>
      <Button onClick={save} disabled={!/^\d{4}$/.test(pin)} className="mt-4">
        {done ? "PIN updated ✓" : "Change PIN"}
      </Button>
    </AdminCard>
  );
}

/* ---------- Create transaction ---------- */
function TransactionCard({ user, call }) {
  const [f, setF] = useState({
    accountId: user.accounts[0]?.id || "",
    dir: "credit",
    title: "",
    amount: "",
    method: "Internal",
    cardId: "",
    date: toDateTimeLocal(),
  });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const [msg, setMsg] = useState("");
  const isCard = !!f.cardId;
  const selectedCard = user.cards.find((c) => c.id === f.cardId);
  // Anything more than a couple of minutes off "now" counts as a backdate.
  const backdated = f.date && Math.abs(Date.now() - new Date(f.date).getTime()) > 120000;

  const submit = async () => {
    const res = await call("addTransaction", {
      ...f,
      cardId: f.cardId || undefined,
      date: f.date ? new Date(f.date).toISOString() : undefined,
    });
    if (!res.ok) {
      setMsg(res.error || "Failed");
      return;
    }
    setMsg(isCard ? "Card charge posted ✓" : "Transaction posted ✓");
    // Keep the date — posting a run of entries for the same day is common.
    setF((p) => ({ ...p, amount: "", title: "" }));
    setTimeout(() => setMsg(""), 1800);
  };

  return (
    <AdminCard
      title="Create transaction"
      desc="Credit/debit an account, or charge a card — or generate a batch."
      action={<TransactionGenerator user={user} call={call} />}
    >
      <FieldGroup className="gap-3">
        <AdminField label="Charge a card (optional)">
          <NativeSelect
            className="w-full"
            value={f.cardId}
            onChange={(e) => {
              const v = e.target.value;
              setF((p) => ({ ...p, cardId: v, dir: v ? "debit" : "credit" }));
            }}
          >
            <NativeSelectOption value="">— No card (account transaction) —</NativeSelectOption>
            {user.cards.map((c) => (
              <NativeSelectOption key={c.id} value={c.id}>
                {c.label} · {c.network.toUpperCase()} ···· {c.number.slice(-4)} · {c.currency}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </AdminField>

        {!isCard && (
          <AdminField label="Account">
            <NativeSelect className="w-full" value={f.accountId} onChange={(e) => set("accountId", e.target.value)}>
              {user.accounts.map((a) => (
                <NativeSelectOption key={a.id} value={a.id}>
                  {a.label} · {a.currency} · {formatMoney(a.balance, a.currency)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>
        )}

        <div className="grid grid-cols-2 gap-3">
          <AdminField label="Type">
            <NativeSelect className="w-full" value={f.dir} onChange={(e) => set("dir", e.target.value)}>
              <NativeSelectOption value={isCard ? "debit" : "credit"}>{isCard ? "Purchase (debit)" : "Credit (money in)"}</NativeSelectOption>
              <NativeSelectOption value={isCard ? "credit" : "debit"}>{isCard ? "Refund (credit)" : "Debit (money out)"}</NativeSelectOption>
            </NativeSelect>
          </AdminField>
          <AdminField label="Amount">
            <Input inputMode="decimal" value={f.amount} onChange={(e) => set("amount", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" />
          </AdminField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <AdminField label={isCard ? "Merchant / description" : "Description"}>
            <Input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={isCard ? "e.g. Apple Store" : "e.g. Salary"} />
          </AdminField>
          {isCard ? (
            <AdminField label="Method">
              <Input value="Card" disabled readOnly />
            </AdminField>
          ) : (
            <AdminField label="Method">
              <NativeSelect className="w-full" value={f.method} onChange={(e) => set("method", e.target.value)}>
                {["Internal", "ACH Credit", "ACH Debit", "Wire", "Card", "Faster Payments"].map((m) => (
                  <NativeSelectOption key={m}>{m}</NativeSelectOption>
                ))}
              </NativeSelect>
            </AdminField>
          )}
        </div>

        <AdminField label="Date posted — set this in the past to backdate">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="tx-date"
              type="datetime-local"
              className="w-auto flex-1"
              value={f.date}
              onChange={(e) => set("date", e.target.value)}
            />
            {DATE_PRESETS.map((p) => (
              <Button key={p.label} type="button" size="sm" variant="secondary" onClick={() => set("date", toDateTimeLocal(p.value()))}>
                {p.label}
              </Button>
            ))}
          </div>
        </AdminField>
      </FieldGroup>

      {backdated && (
        <Alert className="mt-3">
          <Icon.Clock />
          <AlertDescription>
            Backdating to {formatDate(f.date)} at {formatTime(f.date)}. The balance updates now; the entry files itself
            into the member's history in date order.
          </AlertDescription>
        </Alert>
      )}

      {isCard && selectedCard && (
        <Alert className="mt-3">
          <Icon.Card />
          <AlertDescription>
            Charges the card's {selectedCard.currency} account and updates its monthly spend (currently{" "}
            {formatMoney(selectedCard.spent, selectedCard.currency)} of {formatMoney(selectedCard.limit, selectedCard.currency)}).
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-4 flex items-center gap-3">
        <Button onClick={submit} disabled={!(Number(f.amount) > 0)}>
          {isCard ? "Post card charge" : "Post transaction"}
        </Button>
        {msg && <span className="text-sm font-medium text-primary">{msg}</span>}
      </div>
    </AdminCard>
  );
}

/* ---------- Issue card ---------- */
function CardIssueCard({ user, call }) {
  const [f, setF] = useState({ label: "Virtual Card", network: "visa", currency: "USD", limit: "5000" });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const [msg, setMsg] = useState("");
  const submit = async () => {
    await call("addCard", f);
    setMsg("Card issued ✓");
    setTimeout(() => setMsg(""), 1800);
  };
  return (
    <AdminCard title="Issue a card" desc="Create a virtual card for the member.">
      <FieldGroup className="gap-3">
        <AdminField label="Card label">
          <Input value={f.label} onChange={(e) => set("label", e.target.value)} />
        </AdminField>
        <div className="grid grid-cols-3 gap-3">
          <AdminField label="Network">
            <NativeSelect className="w-full" value={f.network} onChange={(e) => set("network", e.target.value)}>
              <NativeSelectOption value="visa">Visa</NativeSelectOption>
              <NativeSelectOption value="mastercard">Mastercard</NativeSelectOption>
            </NativeSelect>
          </AdminField>
          <AdminField label="Currency">
            <NativeSelect className="w-full" value={f.currency} onChange={(e) => set("currency", e.target.value)}>
              {[...new Set(user.accounts.map((a) => a.currency))].map((c) => (
                <NativeSelectOption key={c}>{c}</NativeSelectOption>
              ))}
            </NativeSelect>
          </AdminField>
          <AdminField label="Limit">
            <Input inputMode="numeric" value={f.limit} onChange={(e) => set("limit", e.target.value.replace(/[^0-9]/g, ""))} />
          </AdminField>
        </div>
      </FieldGroup>
      <div className="mt-4 flex items-center gap-3">
        <Button onClick={submit}>Issue card</Button>
        {msg && <span className="text-sm font-medium text-primary">{msg}</span>}
      </div>
      {user.cards.length > 0 && (
        <ItemGroup className="mt-4 gap-1.5">
          {user.cards.map((c) => (
            <Item key={c.id} variant="muted" size="sm">
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full truncate">
                  {c.label} <span className="font-normal text-muted-foreground">· {maskNumber(c.number)}</span>
                </ItemTitle>
              </ItemContent>
              <ItemActions>
                <Badge variant={c.frozen ? "outline" : "secondary"}>{c.frozen ? "Frozen" : "Active"}</Badge>
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${c.label}`}
                        title="Delete this card"
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      />
                    }
                  >
                    <Icon.Trash />
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Remove {c.label} ({maskNumber(c.number)})?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        The card is deleted permanently. Transactions made on it stay in the member's history.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => call("deleteCard", { cardId: c.id })}>
                        Delete card
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      )}
    </AdminCard>
  );
}

/* ---------- Controls: suspend transfers + notifications ---------- */
const NOTIF_TYPES = [
  { value: "info", label: "General info" },
  { value: "security", label: "Security alert" },
  { value: "credit", label: "Money received" },
  { value: "card", label: "Card update" },
];

function ControlsCard({ user, call }) {
  const suspended = user.txSuspended;
  const [reason, setReason] = useState("");
  const [n, setN] = useState({ title: "", body: "", type: "info" });
  const [sent, setSent] = useState(false);
  const setNote = (k, v) => setN((p) => ({ ...p, [k]: v }));

  const sendNotif = async () => {
    const res = await call("sendNotification", n);
    if (res.ok) {
      setSent(true);
      setN({ title: "", body: "", type: "info" });
      setTimeout(() => setSent(false), 1800);
    }
  };

  return (
    <AdminCard title="Account controls" desc="Suspend outgoing transfers and send in-app alerts.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Outgoing transfers</h3>
              <Badge variant={suspended ? "destructive" : "secondary"}>{suspended ? "Suspended" : "Active"}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">When suspended, the member sees a fraud notice and cannot send money.</p>
          </div>
          {suspended ? (
            <>
              <Alert variant="destructive">
                <AlertDescription>Reason shown to member: {user.txSuspendReason || FRAUD_REASON}</AlertDescription>
              </Alert>
              <Button className="self-start" onClick={() => call("reinstateTransactions")}>
                Reinstate transfers
              </Button>
            </>
          ) : (
            <>
              <AdminField label="Reason (optional — defaults to fraud/unknown login)">
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={FRAUD_REASON} />
              </AdminField>
              <Button variant="destructive" className="self-start" onClick={() => call("suspendTransactions", { reason: reason.trim() || undefined })}>
                Suspend transfers
              </Button>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 lg:border-l lg:pl-6">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold">Send notification</h3>
            <p className="text-xs text-muted-foreground">Pushes an in-app alert to the member's bell.</p>
          </div>
          <FieldGroup className="gap-2.5">
            <AdminField label="Title">
              <Input value={n.title} onChange={(e) => setNote("title", e.target.value)} placeholder="e.g. Verify your identity" />
            </AdminField>
            <AdminField label="Message">
              <Textarea className="min-h-[68px] resize-none" value={n.body} onChange={(e) => setNote("body", e.target.value)} placeholder="Short message…" />
            </AdminField>
            <AdminField label="Type">
              <NativeSelect className="w-full" value={n.type} onChange={(e) => setNote("type", e.target.value)}>
                {NOTIF_TYPES.map((t) => (
                  <NativeSelectOption key={t.value} value={t.value}>
                    {t.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </AdminField>
          </FieldGroup>
          <div className="flex items-center gap-3">
            <Button onClick={sendNotif} disabled={!n.title.trim() && !n.body.trim()}>
              Send notification
            </Button>
            {sent && <span className="text-sm font-medium text-primary">Sent ✓</span>}
          </div>
        </div>
      </div>
    </AdminCard>
  );
}

/* ---------- This member's transactions ---------- */
const TX_FILTERS = [
  { id: "pending", label: "Needs review", match: (t) => isPending(t) },
  { id: "completed", label: "Completed", match: (t) => t.status === "completed" },
  { id: "rejected", label: "Declined", match: (t) => t.status === "rejected" },
  { id: "all", label: "All", match: () => true },
];

function UserTransactionsCard({ user, call }) {
  const pendingTx = user.transactions.filter(isPending);
  // Land on the review queue when there is something to decide.
  const [filter, setFilter] = useState(pendingTx.length > 0 ? "pending" : "all");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);

  const match = (TX_FILTERS.find((f) => f.id === filter) || TX_FILTERS[3]).match;
  const list = user.transactions.filter(match);
  const shown = expanded ? list : list.slice(0, 8);

  const decide = async (tx, approve, reason) => {
    const r = await call(approve ? "approveTransaction" : "rejectTransaction", { txId: tx.id, reason });
    if (!r.ok) setError(r.error || "Could not update that transaction.");
    else setError("");
  };

  const backdate = async (tx, date) => {
    const r = await call("setTransactionDate", { txId: tx.id, date });
    if (!r.ok) setError(r.error || "Could not change that date.");
    else setError("");
  };

  return (
    <AdminCard
      title="Transactions"
      desc="Approve or decline what this member submitted, and review their full history."
      action={
        pendingTx.length > 0 ? <Badge variant="outline">{pendingTx.length} awaiting review</Badge> : null
      }
    >
      <FilterGroup
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setExpanded(false);
        }}
        options={TX_FILTERS.map((f) => [f.id, `${f.label} (${user.transactions.filter(f.match).length})`])}
        className="mb-4"
      />

      {error && (
        <Alert variant="destructive" className="mb-3">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {filter === "pending" ? "Nothing is waiting for review." : "No transactions yet."}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {shown.map((tx) => (
            <TransactionReviewRow
              key={tx.id}
              tx={tx}
              onDecide={(approve, reason) => decide(tx, approve, reason)}
              onDate={(date) => backdate(tx, date)}
            />
          ))}
        </div>
      )}

      {list.length > shown.length && (
        <Button variant="outline" onClick={() => setExpanded(true)} className="mt-3 w-full">
          Show all {list.length}
        </Button>
      )}
    </AdminCard>
  );
}

/* ---------- Activity trail ---------- */
const ACTIVITY_FILTERS = [
  { id: "all", label: "Everything", match: () => true },
  { id: "attempts", label: "Attempts & blocks", match: (a) => a.status === "failed" || a.status === "blocked" },
  { id: "money", label: "Money", match: (a) => ["transfer", "withdrawal", "request"].includes(a.kind) },
  { id: "security", label: "Security & sign-ins", match: (a) => ["auth", "security"].includes(a.kind) },
];

function ActivityCard({ user }) {
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);
  const activity = user.activity || [];

  const match = (ACTIVITY_FILTERS.find((f) => f.id === filter) || ACTIVITY_FILTERS[0]).match;
  const list = activity.filter(match);
  const shown = expanded ? list : list.slice(0, 12);

  return (
    <AdminCard
      title="Activity"
      desc="What this member did in the app — including attempts that never went through."
    >
      <FilterGroup
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setExpanded(false);
        }}
        options={ACTIVITY_FILTERS.map((f) => [f.id, `${f.label} (${activity.filter(f.match).length})`])}
        className="mb-2"
      />

      <ActivityList
        items={shown}
        emptyText={
          activity.length === 0
            ? "No activity recorded yet. Sign-ins, transfer attempts and PIN failures will show up here."
            : "Nothing matches this filter."
        }
      />

      {list.length > shown.length && (
        <Button variant="outline" onClick={() => setExpanded(true)} className="mt-3 w-full">
          Show all {list.length}
        </Button>
      )}
    </AdminCard>
  );
}

/* ---------- Delete member ---------- */
function DangerZoneCard({ user }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const matches = confirmEmail.trim().toLowerCase() === (user.email || "").toLowerCase();

  const remove = async () => {
    setBusy(true);
    setError("");
    const r = await adminApi("deleteUser", { userId: user.id, confirmEmail: confirmEmail.trim() });
    if (!r.ok) {
      setError(r.error || "Could not delete this member.");
      setBusy(false);
      return;
    }
    router.replace("/admin");
  };

  return (
    <Card className="ring-destructive/30">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold text-destructive">Delete this member</h2>
          <p className="text-sm text-muted-foreground">
            Removes the sign-in, every account and card, and the full transaction, message and activity history. This
            cannot be undone — suspend the account instead if you only need to block access.
          </p>
        </div>
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) {
              setConfirmEmail("");
              setError("");
            }
          }}
        >
          <AlertDialogTrigger render={<Button variant="destructive" className="self-start" />}>
            <Icon.Trash data-icon="inline-start" /> Delete member
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-destructive">Permanently delete {user.name || user.email}?</AlertDialogTitle>
              <AlertDialogDescription>
                This deletes {user.accounts.length} account{user.accounts.length === 1 ? "" : "s"} and{" "}
                {user.transactions.length} transaction{user.transactions.length === 1 ? "" : "s"}, along with every card,
                message and activity record.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AdminField label={<>Type <span className="font-mono">{user.email}</span> to confirm</>}>
              <Input
                autoFocus
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder={user.email}
                aria-invalid={!!error || undefined}
              />
            </AdminField>
            {error && <FieldError>{error}</FieldError>}
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={remove} disabled={!matches || busy}>
                {busy ? "Deleting…" : "Permanently delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}

/* ---------- Messaging ---------- */
function MessagesCard({ user, call }) {
  const messages = user.messages || [];
  return (
    <AdminCard title="Messages" desc={`In-app conversation with ${user.name || user.email}. Format text, attach images and files.`}>
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto rounded-xl bg-muted/60 p-3">
        {messages.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No messages yet.</p>}
        {messages.map((m) => {
          const admin = m.from === "admin";
          return (
            <div key={m.id} className={`flex ${admin ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${admin ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-card text-card-foreground ring-1 ring-foreground/10"}`}>
                <p className="mb-0.5 text-[11px] font-semibold opacity-80">{admin ? "You (Support)" : m.author || user.name}</p>
                <MessageContent text={m.text} attachments={m.attachments} mine={admin} />
                <p className={`mt-1 text-[10px] ${admin ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{formatTime(m.date)}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border">
        <Composer placeholder="Message this member…" onSend={(payload) => call("sendMessage", payload)} />
      </div>
    </AdminCard>
  );
}

// Single-choice filter chips shared by the transactions and activity cards.
function FilterGroup({ value, onChange, options, className = "" }) {
  return (
    <ToggleGroup
      value={[value]}
      onValueChange={(v) => v.length && onChange(v[0])}
      variant="outline"
      size="sm"
      spacing={2}
      className={`flex-wrap ${className}`}
    >
      {options.map(([id, label]) => (
        <ToggleGroupItem key={id} value={id}>
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
