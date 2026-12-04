"use client";

import Link from "next/link";
import { useBank } from "@/lib/store";
import { Icon } from "./icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Returns the KYC state the member should see, based on the two fields
// support actually drives: profiles.status and profiles.application_stage.
export function kycState(state) {
  if (!state) return "loading";
  if (state.status === "pending" && state.applicationStage === "submitted") return "under_review";
  if (state.status === "pending" && state.applicationStage === "info_requested") return "info_requested";
  if (state.status === "pending") return "needs_kyc"; // in_progress or anything else
  if (state.status === "active") return "verified";
  return state.status; // suspended / anything new
}

export function isVerified(state) {
  return kycState(state) === "verified";
}

// Full banner for the dashboard. Shows the status and (where useful) a link
// back into the application wizard.
export function KycBanner() {
  const { state } = useBank();
  const k = kycState(state);
  if (k === "verified" || k === "loading") return null;

  if (k === "under_review") {
    return (
      <div className="mx-4 mt-4 rounded-2xl border border-amber-200/60 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400">
            <Icon.Clock className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">Verification in review</p>
              <Badge variant="outline" className="border-amber-500/40 text-amber-800 dark:text-amber-200">1–2 business days</Badge>
            </div>
            <p className="mt-1 text-xs text-amber-900/80 dark:text-amber-100/80">
              Support is reviewing your documents. Transfers will unlock as soon as you&apos;re verified.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isInfoRequested = k === "info_requested";
  return (
    <div className="mx-4 mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/15 text-destructive">
          <Icon.Shield className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-destructive">
              {isInfoRequested ? "Verification needs more info" : "Finish your verification"}
            </p>
            <Badge variant="outline" className="border-destructive/40 text-destructive">Required</Badge>
          </div>
          <p className="mt-1 text-xs text-destructive/80">
            {isInfoRequested
              ? "Support asked for a few more details. Complete them to unlock transfers, cards and loans."
              : "Add your details and ID to unlock transfers, cards and loans. Takes about 5 minutes."}
          </p>
          <Button
            render={<Link href="/application" />}
            nativeButton={false}
            size="sm"
            className="mt-3"
          >
            {isInfoRequested ? "Update my info" : "Continue verification"}
            <Icon.ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// Inline notice for pages where an unverified member can't act (send, cards…).
export function KycLockedNotice({ action = "transfer money" }) {
  const { state } = useBank();
  const k = kycState(state);
  if (k === "verified") return null;
  const underReview = k === "under_review";
  return (
    <div className="mx-4 mt-4 flex flex-col items-center justify-center gap-4 rounded-2xl border bg-card p-8 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-foreground">
        <Icon.Lock className="size-7" />
      </span>
      <div>
        <p className="font-display text-lg font-semibold">
          {underReview ? "Waiting on verification" : "Verify your identity first"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {underReview
            ? `You'll be able to ${action} as soon as support finishes reviewing your application.`
            : `Finish your KYC to ${action} with Finova Corp.`}
        </p>
      </div>
      {!underReview && (
        <Button render={<Link href="/application" />} nativeButton={false}>
          Continue verification
          <Icon.ArrowRight data-icon="inline-end" />
        </Button>
      )}
    </div>
  );
}
