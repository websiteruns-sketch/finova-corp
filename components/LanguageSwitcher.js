"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { Icon } from "./icons";
import { LANGUAGES, t } from "@/lib/i18n";
import { useLanguage } from "@/lib/language";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// Globe button that opens a searchable language list. `compact` shows only
// the icon (headers); otherwise the current language's own name is shown.
// The list is marked translate="no" so every language keeps its own name.
// (`align` is accepted for older call sites; the picker is a centred dialog.)
// eslint-disable-next-line no-unused-vars
export function LanguageSwitcher({ compact = false, className = "", align = "end" }) {
  const { locale, setLocale } = useLanguage();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = LANGUAGES.find((l) => l.locale === locale) || LANGUAGES[0];

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return LANGUAGES;
    return LANGUAGES.filter((l) => l.label.toLowerCase().includes(s) || l.native.toLowerCase().includes(s));
  }, [q]);

  const pick = (next) => {
    setOpen(false);
    setQ("");
    if (next !== locale) setLocale(next);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={compact ? "icon-lg" : "default"}
        onClick={() => setOpen(true)}
        aria-label={t("lang.change")}
        title={t("lang.change")}
        className={`${compact ? "size-10 rounded-full" : "rounded-full"} ${className}`}
      >
        <Icon.Globe data-icon={compact ? undefined : "inline-start"} />
        {!compact && (
          <span translate="no" className="notranslate max-w-32 truncate">
            {current.native}
          </span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="notranslate flex max-h-[min(640px,85dvh)] flex-col gap-0 p-0 sm:max-w-md" translate="no">
          <DialogHeader className="border-b px-5 pt-5 pb-4">
            <DialogTitle>Language</DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-xs">
              <GoogleG className="size-3.5" /> Translated by Google
            </DialogDescription>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search languages"
                aria-label="Search languages"
                className="h-10 pl-9"
              />
            </div>
          </DialogHeader>
          <ul className="no-scrollbar flex-1 overflow-y-auto p-2" role="listbox" aria-label="Language">
            {list.map((l) => {
              const active = l.locale === current.locale;
              return (
                <li key={l.locale}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => pick(l.locale)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted ${active ? "bg-accent" : ""}`}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={`truncate text-sm ${active ? "font-semibold" : "font-medium"}`}>{l.native}</span>
                      {l.native !== l.label && <span className="truncate text-xs text-muted-foreground">{l.label}</span>}
                    </span>
                    {active && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No languages match “{q}”.</li>}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}

function GoogleG({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z" />
    </svg>
  );
}
