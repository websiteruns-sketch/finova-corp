"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useBank } from "@/lib/store";
import { PinPad } from "./PinPad";
import { LogoStacked, Avatar } from "./Brand";
import { Icon } from "./icons";
import { SuspendedNotice } from "./SuspendedNotice";
import { ApplicationWizard } from "./application/ApplicationWizard";
import { Onboarding } from "./application/Onboarding";
import { openSupportChat } from "./ChatWidget";
import { isAdminEmailClient } from "@/lib/adminAuth";
import { BRAND } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";

const UNLOCK_KEY = "mw_unlocked";
// Routes that never require the app lock / session — auth, admin, and every
// public marketing page.
const PUBLIC_PREFIXES = ["/", "/login", "/signup", "/admin", "/banking", "/loans", "/insurance"];
const isPublic = (path) =>
  PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));

export function AppGate({ children }) {
  const { hydrated, state, session, actions, refresh } = useBank();
  const pathname = usePathname();
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(false);
  const [checked, setChecked] = useState(false);

  const loggedIn = !!session;
  const isAdmin = loggedIn && isAdminEmailClient(session.email);

  // Re-sync the unlock flag on mount and whenever auth/route changes
  // (e.g. right after login sets it).
  useEffect(() => {
    try {
      setUnlocked(sessionStorage.getItem(UNLOCK_KEY) === "1");
    } catch (e) {}
    setChecked(true);
  }, [loggedIn, pathname]);

  // Redirect to login when a private route is visited with no session.
  useEffect(() => {
    if (hydrated && checked && !isPublic(pathname) && !loggedIn) {
      router.replace("/login");
    }
  }, [hydrated, checked, pathname, loggedIn, router]);

  // Keep admins in the admin console — the consumer app is separate.
  useEffect(() => {
    if (hydrated && checked && isAdmin && !isPublic(pathname)) {
      router.replace("/admin");
    }
  }, [hydrated, checked, isAdmin, pathname, router]);

  // Public marketing / auth / admin routes render immediately.
  if (isPublic(pathname)) return children;

  if (!hydrated || !checked) return <Splash />;

  if (!loggedIn) return <Splash />; // redirecting to /login

  if (isAdmin) return <Splash />; // admins are redirected to /admin

  if (!state) return <Splash />; // signed in, loading account data

  if (state.status === "pending") {
    // Self-service applicants fill in phases 2–3 (details, identity
    // documents, PIN) before their application goes to support.
    if (state.applicationStage === "in_progress" || state.applicationStage === "info_requested") {
      return <ApplicationWizard />;
    }
    return <PendingScreen onLogout={actions.logout} onRefresh={refresh} />;
  }

  if (state.status === "suspended") {
    return <SuspendedScreen reason={state.suspendReason} onLogout={actions.logout} />;
  }

  if (!unlocked) {
    return (
      <LockScreen
        user={state}
        verify={actions.verifyPin}
        onFailure={() =>
          actions.logActivity({
            kind: "security",
            title: "Failed app unlock",
            detail: "Incorrect PIN on the lock screen",
            status: "failed",
          })
        }
        onLogout={actions.logout}
        onUnlock={() => {
          try {
            sessionStorage.setItem(UNLOCK_KEY, "1");
          } catch (e) {}
          setUnlocked(true);
        }}
      />
    );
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

function LockScreen({ user, verify, onUnlock, onLogout, onFailure }) {
  const [errorSignal, setErrorSignal] = useState(0);
  const [error, setError] = useState("");

  const handle = (pin) => {
    if (verify(pin)) {
      setError("");
      onUnlock();
    } else {
      setError(t("lock.wrongPin"));
      setErrorSignal((n) => n + 1);
      onFailure?.();
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-linear-to-b from-brand-700 to-brand-900 text-white">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center px-6 pt-16">
        <LogoStacked mono className="h-24 w-auto" />
        <div className="mt-10 flex flex-col items-center">
          <Avatar name={user.name} src={user.avatar} size={64} />
          <p className="mt-3 text-lg font-semibold">{t("lock.welcome", { name: user.name.split(" ")[0] })}</p>
          <p className="text-sm text-white/70">{t("lock.enterPin")}</p>
        </div>
        <div className="mt-8 w-full">
          <PinPad dark onComplete={handle} error={error} errorSignal={errorSignal} />
        </div>
        <Button variant="link" onClick={openSupportChat} className="mt-6 text-white">
          {t("lock.forgot")}
        </Button>
        <Button variant="ghost" onClick={onLogout} className="mt-1 text-white/80 hover:bg-white/10 hover:text-white">
          {t("lock.notYou")}
        </Button>
      </div>
      <p className="pb-[max(20px,env(safe-area-inset-bottom))] pt-4 text-center text-[11px] text-white/50">
        {BRAND.name} · {t("lock.secured")}
      </p>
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
