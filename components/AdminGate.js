"use client";

import { Children, cloneElement, isValidElement, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo, LogoStacked } from "./Brand";
import { Icon } from "./icons";
import { ThemeToggle } from "./ThemeToggle";
import { useBank } from "@/lib/store";
import { isAdminEmailClient } from "@/lib/adminAuth";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";

export function AdminGate({ children }) {
  const { hydrated, session, actions } = useBank();
  const router = useRouter();

  if (!hydrated) {
    return (
      <div className="grid min-h-screen place-items-center bg-muted/40">
        <Spinner className="size-6 text-primary" />
      </div>
    );
  }

  if (!session) {
    return (
      <Centered>
        <AdminLoginForm actions={actions} />
      </Centered>
    );
  }

  if (!isAdminEmailClient(session.email)) {
    return (
      <Centered>
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-semibold tracking-tight">Access denied</CardTitle>
          <CardDescription>
            You're signed in as <span className="font-semibold">{session.email}</span>, which isn't an admin account.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-2">
          <Button render={<Link href="/dashboard" />} nativeButton={false} variant="outline">
            Go to app
          </Button>
          <Button
            onClick={async () => {
              await actions.logout();
              router.replace("/login");
            }}
          >
            Sign out
          </Button>
        </CardContent>
      </Centered>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <Badge variant="secondary">Admin Console</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-2 hidden text-xs text-muted-foreground sm:block">{session.email}</span>
            <ThemeToggle className="mr-2" />
            <AdminNav />
            <Button
              variant="secondary"
              size="sm"
              className="ml-1"
              onClick={async () => {
                await actions.logout();
                router.replace("/login");
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6">{children}</main>
    </div>
  );
}

const ADMIN_NAV = [
  ["/admin", "Members"],
  ["/admin/transactions", "Transactions"],
  ["/admin/inbox", "Inbox"],
  ["/admin/otp", "OTP"],
  ["/dashboard", "App"],
];

function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-0.5">
      {ADMIN_NAV.map(([href, label]) => {
        const active = href === "/admin" ? pathname === "/admin" || /^\/admin\/(?!transactions|inbox|otp)/.test(pathname) : pathname.startsWith(href);
        return (
          <Button
            key={href}
            render={<Link href={href} />}
            nativeButton={false}
            variant={active ? "secondary" : "ghost"}
            size="sm"
            className={active ? "bg-accent text-accent-foreground" : "text-muted-foreground"}
          >
            {label}
          </Button>
        );
      })}
    </nav>
  );
}

function AdminLoginForm({ actions }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const res = await actions.login(email, password);
    if (!res.ok) {
      setError(res.error || "Unable to sign in.");
      setBusy(false);
      return;
    }
    try {
      sessionStorage.setItem("mw_unlocked", "1");
    } catch (err) {}
    // AdminGate re-renders once the session updates; no redirect needed.
  };

  return (
    <>
      <CardHeader className="text-center">
        <CardTitle className="text-xl font-semibold tracking-tight">Admin Console</CardTitle>
        <CardDescription>Sign in with an admin account to continue.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit}>
          <FieldGroup className="gap-4">
            <Field data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="admin-email">Email address</FieldLabel>
              <Input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                autoComplete="email"
                aria-invalid={!!error || undefined}
                className="h-10"
              />
            </Field>
            <Field data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="admin-password">Password</FieldLabel>
              <InputGroup className="h-10">
                <InputGroupInput
                  id="admin-password"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  aria-invalid={!!error || undefined}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-xs" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
                    {show ? <Icon.EyeOff /> : <Icon.Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Button type="submit" disabled={busy} size="lg" className="h-10 w-full">
              {busy && <Spinner data-icon="inline-start" />}
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </FieldGroup>
        </form>
        <p className="mt-5 text-center text-xs text-muted-foreground">
          <Link href="/login" className="hover:text-foreground">
            Back to member sign in
          </Link>
        </p>
      </CardContent>
    </>
  );
}

function Centered({ children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-muted/40 px-5">
      <Card className="w-full max-w-sm">
        <div className="flex justify-center pt-2">
          <LogoStacked className="h-24 w-auto" />
        </div>
        {children}
      </Card>
    </div>
  );
}

/* Shared UI atoms for admin pages */
export function AdminCard({ title, desc, children, action }) {
  return (
    <Card>
      {(title || action) && (
        <CardHeader>
          {title && <CardTitle className="font-semibold">{title}</CardTitle>}
          {desc && <CardDescription>{desc}</CardDescription>}
          {action && <CardAction>{action}</CardAction>}
        </CardHeader>
      )}
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// Label + control. Wires the label to the (single) child control via an id.
export function AdminField({ label, children }) {
  const autoId = useId();
  const only = Children.count(children) === 1 && isValidElement(children) ? children : null;
  const id = only?.props.id || autoId;
  return (
    <Field>
      <FieldLabel htmlFor={only ? id : undefined}>{label}</FieldLabel>
      {only ? cloneElement(only, { id }) : children}
    </Field>
  );
}
