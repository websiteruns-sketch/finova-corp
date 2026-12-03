"use client";

import { CategoryIcon } from "./icons";
import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { formatMoney, formatDateTime, formatTime } from "@/lib/format";
import { t } from "@/lib/i18n";

// Statuses worth calling out next to the date. Completed is the norm, so it
// gets no badge.
const STATUS_BADGE = {
  pending: { key: "tx.pending", variant: "outline" },
  processing: { key: "tx.processing", variant: "outline" },
  rejected: { key: "tx.declined", variant: "destructive" },
};

// `showDate` is off where rows already sit under a day heading (the history
// screen); everywhere else the row carries its own date, otherwise a payment
// from three weeks ago just reads "14:32".
export function TransactionRow({ tx, onClick, showDate = true }) {
  const credit = tx.dir === "credit";
  const badge = STATUS_BADGE[tx.status];
  return (
    <Item
      render={<button type="button" onClick={onClick} />}
      size="sm"
      className="-mx-2 w-[calc(100%+1rem)] cursor-pointer px-2 text-left hover:bg-muted/60"
    >
      <ItemMedia
        className={`size-10 rounded-xl ${credit ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
      >
        <CategoryIcon category={tx.category} className="size-[18px]" />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle className="w-full truncate">{tx.title}</ItemTitle>
        <ItemDescription className="flex items-center gap-1 text-xs">
          <span className="truncate">
            {tx.method} · {showDate ? formatDateTime(tx.date) : formatTime(tx.date)}
          </span>
          {badge && (
            <Badge variant={badge.variant} className="h-4 px-1.5 text-[10px]">
              {t(badge.key)}
            </Badge>
          )}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <span className={`tabular text-sm font-semibold ${credit ? "text-primary" : "text-foreground"}`}>
          {credit ? "+" : "−"}
          {formatMoney(tx.amount, tx.currency)}
        </span>
      </ItemActions>
    </Item>
  );
}
