"use client";

import { Fragment } from "react";
import { Sheet } from "./Sheet";
import { Icon } from "./icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatMoney, formatDate, formatTime } from "@/lib/format";
import { t, tCat } from "@/lib/i18n";

const STATUS_VARIANT = { completed: "secondary", rejected: "destructive" };

// Transaction details bottom sheet, shared by the dashboard and history.
export function TxDetailSheet({ tx, onClose, title }) {
  title = title || t("tx.details");
  const credit = tx?.dir === "credit";
  const rows = tx
    ? [
        [t("tx.category"), tCat(tx.category)],
        [t("tx.method"), tx.method],
        [t("tx.date"), formatDate(tx.date)],
        [t("tx.time"), formatTime(tx.date)],
        tx.memo ? [t("tx.memo"), tx.memo] : null,
        [t("tx.reference"), tx.id.toUpperCase()],
      ].filter(Boolean)
    : [];

  return (
    <Sheet open={!!tx} onClose={onClose} title={title}>
      {tx && (
        <div className="flex flex-col gap-4 pb-2">
          <div className="flex flex-col items-center gap-1 py-3">
            <span
              className={`grid size-14 place-items-center rounded-full ${
                credit ? "bg-primary/10 text-primary" : "bg-muted text-foreground"
              }`}
            >
              {credit ? <Icon.Receive className="size-7" /> : <Icon.Send className="size-7" />}
            </span>
            <p className={`tabular mt-2 text-3xl font-semibold tracking-tight ${credit ? "text-primary" : ""}`}>
              {credit ? "+" : "−"}
              {formatMoney(tx.amount, tx.currency)}
            </p>
            <p className="text-sm font-medium">{tx.title}</p>
            <Badge variant={STATUS_VARIANT[tx.status] || "outline"} className="mt-1">
              {t(`tx.status.${tx.status}`)}
            </Badge>
          </div>
          <Card size="sm">
            <CardContent className="flex flex-col">
              {rows.map(([label, value], i) => (
                <Fragment key={label}>
                  {i > 0 && <Separator />}
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="truncate font-medium">{value}</span>
                  </div>
                </Fragment>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </Sheet>
  );
}
