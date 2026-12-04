"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useBank } from "@/lib/store";
import { LogoStacked } from "./Brand";
import { SuspendedNotice } from "./SuspendedNotice";
import { ApplicationWizard } from "./application/ApplicationWizard";
import { Onboarding } from "./application/Onboarding";
import { isAdminEmailClient } from "@/lib/adminAuth";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";

// Routes that never require a session — auth, admin, and every public
// marketing page.
const PUBLIC_PREFIXES = ["/", "/login", "/signup", "/admin", "/banking", "/loans", "/insurance"];
const isPublic = (path) =>
  PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));

export function AppGate({ children }) {
  const { hydrated, state, session, actions } = useBank();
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
  // transfer screens stay locked until support has verified them. Only a
  // denied (suspended) account is fully blocked.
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
