"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatMoney } from "@/lib/format";

// Horizontal account switcher (single choice). `show` picks the second line:
// "balance" (default) or "currency".
export function AccountPicker({ accounts, value, onChange, show = "balance", className = "" }) {
  return (
    <ToggleGroup
      value={[value]}
      onValueChange={(v) => v.length && onChange(v[0])}
      variant="outline"
      spacing={2}
      className={`no-scrollbar flex-nowrap overflow-x-auto ${className}`}
    >
      {accounts.map((a) => (
        <ToggleGroupItem
          key={a.id}
          value={a.id}
          className="h-auto shrink-0 flex-col items-start gap-0 rounded-xl bg-card px-3 py-2"
        >
          <span className="text-[11px] font-medium opacity-70">{a.label}</span>
          <span className="tabular text-sm font-semibold">
            {show === "currency" ? a.currency : formatMoney(a.balance, a.currency)}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
