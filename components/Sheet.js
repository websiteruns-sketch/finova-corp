"use client";

import {
  Sheet as SheetRoot,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { t } from "@/lib/i18n";

// Bottom sheet — a thin wrapper over the shadcn Sheet so existing call sites
// keep their simple { open, onClose, title } API.
export function Sheet({ open, onClose, title, children, maxH = "80%" }) {
  return (
    <SheetRoot open={open} onOpenChange={(next) => !next && onClose?.()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto max-w-lg gap-0 rounded-t-3xl pb-[max(20px,env(safe-area-inset-bottom))]"
        style={{ maxHeight: maxH }}
      >
        <div className="flex justify-center pt-3">
          <span className="h-1.5 w-10 rounded-full bg-muted" />
        </div>
        <SheetHeader className={title ? "items-center pb-2" : "sr-only"}>
          <SheetTitle className="font-semibold">{title || t("common.details")}</SheetTitle>
        </SheetHeader>
        <div className="no-scrollbar overflow-y-auto px-5 pb-2">{children}</div>
      </SheetContent>
    </SheetRoot>
  );
}
