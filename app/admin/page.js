"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminGate, AdminCard, AdminField } from "@/components/AdminGate";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Avatar } from "@/components/Brand";
import { Icon } from "@/components/icons";
import { adminApi } from "@/lib/adminApi";
import { formatMoney } from "@/lib/format";

export default function AdminHome() {
  return (
    <AdminGate>
      <AdminDashboard />
    </AdminGate>
  );
}

function AdminDashboard() {
  const [users, setUsers] = useState(null);
  const [pendingTx, setPendingTx] = useState(0);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [loadError, setLoadError] = useState("");

  const load = async () => {
    setLoadError("");
    const r = await adminApi("listUsers");
    if (r.ok) {
      setUsers(r.users);
      setPendingTx(r.pendingTx || 0);
    } else {
      setLoadError(r.error || "Could not load members.");
      setUsers([]); // unblock the skeleton so we can show the error
    }
  };
  useEffect(() => {
    load();
  }, []);

  if (!users) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const errorBanner = loadError ? (
    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
      <p className="font-semibold">Members could not be loaded.</p>
      <p className="mt-1 text-xs opacity-80">{loadError}</p>
      <Button onClick={load} size="sm" variant="outline" className="mt-3">
        Retry
      </Button>
    </div>
  ) : null;

  const totalUSD = users.reduce((s, u) => s + (u.usdCurrency === "USD" ? u.usdBalance || 0 : 0), 0);
  const pendingCount = users.filter((u) => u.status === "pending").length;

  const approve = async (userId) => {
    await adminApi("approveUser", { userId });
    load();
  };

  return (
    <div className="flex flex-col gap-6">
      {errorBanner}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Stat label="Members" value={users.length} />
        <Stat label="Pending" value={pendingCount} highlight={pendingCount > 0} />
        <Stat label="Active" value={users.filter((u) => u.status === "active").length} />
        <Stat label="Suspended" value={users.filter((u) => u.status === "suspended").length} />
        <Stat label="USD on platform" value={formatMoney(totalUSD, "USD")} />
      </div>

      <ItemGroup className="gap-3">
        <ShortcutItem href="/admin/otp" icon={Icon.Lock} title="Transfer OTP codes" desc="Generate a 15-minute code for a member's transfer" />
        <ShortcutItem href="/admin/inbox" icon={Icon.Chat} title="Support inbox" desc="Live chat from members and from visitors without an account" />
        <ShortcutItem
          href="/admin/transactions"
          icon={Icon.History}
          title="Transactions"
          desc={
            pendingTx > 0
              ? `${pendingTx} transaction${pendingTx === 1 ? "" : "s"} awaiting approval`
              : "Review every transaction on the platform"
          }
          badge={pendingTx > 0 ? pendingTx : null}
        />
      </ItemGroup>

      <AdminCard
        title="Members"
        desc="Manage profiles, transactions, cards and messages."
        action={
          <Button onClick={() => setCreating(true)}>
            <Icon.Plus data-icon="inline-start" /> Create profile
          </Button>
        }
      >
        {users.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No members yet</EmptyTitle>
              <EmptyDescription>Create the first profile above, or have someone sign up.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="gap-0">
            {users.map((u, i) => (
              <div key={u.id}>
                {i > 0 && <ItemSeparator className="my-0" />}
                <Item className="rounded-none px-0">
                  <ItemMedia>
                    <Avatar name={u.name || u.email} src={u.avatar} size={44} />
                  </ItemMedia>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="w-full truncate">
                      <Link href={`/admin/${u.id}`} className="hover:underline">
                        {u.name || "—"}
                      </Link>
                    </ItemTitle>
                    <ItemDescription className="truncate">{u.email}</ItemDescription>
                  </ItemContent>
                  <div className="hidden flex-col items-end sm:flex">
                    <span className="tabular text-sm font-semibold">
                      {u.usdBalance != null ? formatMoney(u.usdBalance, u.usdCurrency) : "—"}
                    </span>
                    <span className="text-xs text-muted-foreground">{u.accountCount} account(s)</span>
                  </div>
                  <ItemActions>
                    <Badge variant={STATUS_VARIANT[u.status] || "outline"} className="capitalize">
                      {u.status === "pending" ? pendingLabel(u.applicationStage) : u.status}
                    </Badge>
                    {u.status === "pending" && (u.applicationStage === "submitted" || u.applicationStage === "complete") && (
                      <Button size="sm" onClick={() => approve(u.id)}>
                        Approve
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleting(u)}
                      aria-label={`Delete ${u.name || u.email}`}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Icon.Trash />
                    </Button>
                    <Button render={<Link href={`/admin/${u.id}`} />} nativeButton={false} variant="ghost" size="icon-sm" aria-label={`Open ${u.name || u.email}`}>
                      <Icon.ChevronRight />
                    </Button>
                  </ItemActions>
                </Item>
              </div>
            ))}
          </ItemGroup>
        )}
      </AdminCard>

      <CreateProfileModal
        open={creating}
        onClose={() => setCreating(false)}
        onDone={() => {
          setCreating(false);
          load();
        }}
      />

      <DeleteMemberModal
        user={deleting}
        onClose={() => setDeleting(null)}
        onDone={() => {
          setDeleting(null);
          load();
        }}
      />
    </div>
  );
}

// Where a pending member is in the account application.
function pendingLabel(stage) {
  return (
    {
      in_progress: "Applying",
      info_requested: "Changes requested",
      submitted: "Ready for review",
    }[stage] || "Pending review"
  );
}

const STATUS_VARIANT = { active: "secondary", pending: "outline", suspended: "destructive" };

function ShortcutItem({ href, icon: I, title, desc, badge }) {
  return (
    <Item render={<Link href={href} />} variant="outline" className="bg-card">
      <ItemMedia className="size-11 rounded-full bg-accent text-accent-foreground">
        <I className="size-5" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription>{desc}</ItemDescription>
      </ItemContent>
      <ItemActions>
        {badge != null && <Badge>{badge}</Badge>}
        <Icon.ChevronRight className="size-5 text-muted-foreground" />
      </ItemActions>
    </Item>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className={`text-2xl font-semibold tracking-tight ${highlight ? "text-primary" : ""}`}>{value}</CardTitle>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
    </Card>
  );
}

function DeleteMemberModal({ user, onClose, onDone }) {
  const [confirmEmail, setConfirmEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const matches = !!user && confirmEmail.trim().toLowerCase() === (user.email || "").toLowerCase();

  const remove = async () => {
    setBusy(true);
    setError("");
    const r = await adminApi("deleteUser", { userId: user.id, confirmEmail: confirmEmail.trim() });
    setBusy(false);
    if (!r.ok) {
      setError(r.error || "Could not delete this member.");
      return;
    }
    setConfirmEmail("");
    onDone();
  };

  return (
    <AlertDialog
      open={!!user}
      onOpenChange={(next) => {
        if (!next) {
          setConfirmEmail("");
          setError("");
          onClose();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">Delete member</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes <span className="font-semibold text-foreground">{user?.name || user?.email}</span>, their
            sign-in, every account and card, and the full transaction, message and activity history. It cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Field data-invalid={!!error || undefined}>
          <FieldLabel htmlFor="confirm-email">
            Type <span className="font-mono">{user?.email}</span> to confirm
          </FieldLabel>
          <Input
            id="confirm-email"
            autoFocus
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            placeholder={user?.email}
            aria-invalid={!!error || undefined}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove} disabled={!matches || busy}>
            {busy && <Spinner data-icon="inline-start" />}
            {busy ? "Deleting…" : "Permanently delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CreateProfileModal({ open, onClose, onDone }) {
  const empty = { name: "", email: "", password: "", openingBalance: "" };
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const valid = f.name.trim() && /\S+@\S+\.\S+/.test(f.email) && f.password.length >= 6;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    const res = await adminApi("createUser", {
      name: f.name.trim(),
      email: f.email.trim(),
      password: f.password,
      openingBalance: f.openingBalance,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Could not create profile.");
      return;
    }
    setF(empty);
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Create member profile</DialogTitle>
            <DialogDescription>The member can sign in straight away with this email and password.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="gap-4">
            <AdminField label="Full name">
              <Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Jane Cooper" />
            </AdminField>
            <AdminField label="Email">
              <Input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="jane@email.com" />
            </AdminField>
            <div className="grid grid-cols-2 gap-3">
              <AdminField label="Password">
                <Input value={f.password} onChange={(e) => set("password", e.target.value)} placeholder="min 6 chars" />
              </AdminField>
              <AdminField label="Opening balance (USD)">
                <Input
                  inputMode="decimal"
                  value={f.openingBalance}
                  onChange={(e) => set("openingBalance", e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="0.00"
                />
              </AdminField>
            </div>
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={!valid || busy}>
              {busy && <Spinner data-icon="inline-start" />}
              {busy ? "Creating…" : "Create profile"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
