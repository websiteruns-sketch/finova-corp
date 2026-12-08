"use client";

import { Icon } from "./icons";
import { FRAUD_REASON } from "@/lib/store";
import { tRich } from "@/lib/trich";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { t } from "@/lib/i18n";

// Shared fraud/suspension notice. `variant` = "account" | "transactions".
export function SuspendedNotice({ variant = "account", reason, children }) {
  const isTx = variant === "transactions";
  const title = isTx ? t("susp.txTitle") : t("susp.accTitle");
  const why = reason || FRAUD_REASON;
  // The stock reason is translated; a reason typed by an admin is shown as written.
  const shownWhy = why === FRAUD_REASON ? t("susp.defaultReason") : why;
  const body = t(isTx ? "susp.txBody" : "susp.accBody", { why: shownWhy });

  return (
    <Empty className="max-w-md">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-16 rounded-full bg-destructive/10 text-destructive [&_svg:not([class*='size-'])]:size-8">
          <Icon.Shield />
        </EmptyMedia>
        <EmptyTitle className="text-2xl font-semibold tracking-tight">{title}</EmptyTitle>
        <EmptyDescription>{body}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Alert variant="destructive" className="text-left">
          <Icon.Lock />
          <AlertDescription>
            {tRich("susp.reference", {
              ref: <span className="font-semibold uppercase">CASE-{String(Math.abs(hashReason(why))).slice(0, 6)}</span>,
            })}
          </AlertDescription>
        </Alert>
        <Button render={<a href="mailto:support@finovacorp.online" />} nativeButton={false} size="lg" className="h-12 w-full max-w-[320px] rounded-xl">
          <Icon.Chat data-icon="inline-start" /> {t("common.contactSupport")}
        </Button>
        {children}
      </EmptyContent>
    </Empty>
  );
}

function hashReason(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return h;
}
