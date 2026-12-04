"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useBank } from "@/lib/store";
import { LogoStacked } from "./Brand";
import { Icon } from "./icons";
import { SuspendedNotice } from "./SuspendedNotice";
import { ApplicationWizard } from "./application/ApplicationWizard";
import { Onboarding } from "./application/Onboarding";
import { isAdminEmailClient } from "@/lib/adminAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";

// Routes that never require a session — auth, admin, and every public
// marketing page.
const PUBLIC_PREFIXES = ["/", "/login", "/signup", "/admin", "/banking", "/loans", "/insurance"];
const isPublic = (path) =>
  PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));

export function AppGate({ children }) {
  const { hydrated, state, session, actions, refresh } = useBank();
  const pathname = usePathname();
  const router = useRouter();

  const loggedIn = !!session;
  const isAdmin = loggedIn && isAdminEmailClient(session.email);

  // Redirect to login when a private route is visited with no session.
  useEffect(() => {
    if (hydrated && !isPublic(pathname) && !loggedIn) {
      router.replace("/login");
    }
  }, [hydrated, pathname, loggedIn, router]);

  // Keep admins in the admin console — the consumer app is separate.
  useEffect(() => {
    if (hydrated && isAdmin && !isPublic(pathname)) {
      router.replace("/admin");
    }
  }, [hydrated, isAdmin, pathname, router]);

  // Public marketing / auth / admin routes render immediately.
  if (isPublic(pathname)) return children;

  if (!hydrated) return <Splash />;

  if (!loggedIn) return <Splash />; // redirecting to /login

  if (isAdmin) return <Splash />; // admins are redirected to /admin

  if (!state) return <Splash />; // signed in, loading account data

  // The KYC wizard lives at /application. Members can start it, skip back to
  // the dashboard, and resume later — the dashboard shows a banner and the
  // transfer screens stay locked until support has verified them. Only the
  // "submitted, waiting for review" state still blocks the whole app.
  if (state.status === "pending" && state.applicationStage === "submitted") {
    return <PendingScreen onLogout={actions.logout} onRefresh={refresh} />;
  }
  if (state.status === "pending" && pathname.startsWith("/application")) {
    return <ApplicationWizard />;
  }

  if (state.status === "suspended") {
    return <SuspendedScreen reason={state.suspendReason} onLogout={actions.logout} />;
  }

  // First visit after approval: the welcome walkthrough (self-signups only).
  if (!state.onboarded) return <Onboarding />;

  return children;
}

function Splash() {
  return (
    <div className="grid min-h-dvh w-full place-items-center bg-background">
      <div className="flex animate-fade-in flex-col items-center">
        <LogoStacked className="h-36 w-auto" />
        <Spinner className="mt-8 size-6 text-primary" />
      </div>
    </div>
  );
}

function PendingScreen({ onLogout, onRefresh }) {
  const [checking, setChecking] = useState(false);
  const steps = [
    { title: t("pending.s1"), body: t("pending.s1b"), state: "done" },
    { title: t("pending.s2"), body: t("pending.s2b"), state: "done" },
    { title: t("pending.s3"), body: t("pending.s3b"), state: "active" },
    { title: t("pending.s4"), body: t("pending.s4b"), state: "upcoming" },
  ];

  const check = async () => {
    setChecking(true);
    try {
      await onRefresh?.();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-muted/40 px-6 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-accent-foreground">
            <Icon.Clock className="size-8" />
          </span>
          <CardTitle className="mt-3 text-2xl font-semibold tracking-tight">{t("pending.title")}</CardTitle>
          <CardDescription>{t("pending.body")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col gap-5">
            {steps.map((s) => (
              <li key={s.title} className="flex gap-3.5">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                    s.state === "done"
                      ? "bg-primary text-primary-foreground"
                      : s.state === "active"
                      ? "border-2 border-primary text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {s.state === "done" ? <Icon.Check className="size-4" strokeWidth={3} /> : s.state === "active" ? <Spinner className="size-3.5" /> : ""}
                </span>
                <div className="flex flex-col">
                  <span className={`text-sm font-semibold ${s.state === "upcoming" ? "text-muted-foreground" : ""}`}>{s.title}</span>
                  <span className="text-xs text-muted-foreground">{s.body}</span>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
        <CardFooter className="flex-col gap-2">
          <Button onClick={check} disabled={checking} size="lg" className="h-11 w-full">
            {checking && <Spinner data-icon="inline-start" />}
            {checking ? t("pending.checking") : t("pending.check")}
          </Button>
          <Button render={<a href="mailto:support@finovacorp.com" />} nativeButton={false} variant="outline" size="lg" className="h-11 w-full">
            {t("common.contactSupport")}
          </Button>
          <Button variant="ghost" onClick={onLogout} className="w-full">
            {t("common.logOut")}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

function SuspendedScreen({ reason, onLogout }) {
  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-background px-4">
      <SuspendedNotice variant="account" reason={reason}>
        <Button variant="ghost" onClick={onLogout}>
          {t("common.logOut")}
        </Button>
      </SuspendedNotice>
    </div>
  );
}
