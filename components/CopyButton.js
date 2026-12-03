"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function CopyButton({ value, label, className = "", compact = false }) {
  label = label || t("common.copy");
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
    } catch (e) {
      /* ignore */
    }
    setDone(true);
    setTimeout(() => setDone(false), 1400);
  };
  if (compact) {
    return (
      <Button onClick={copy} aria-label={label} variant="ghost" size="icon-sm" className={className}>
        {done ? <Icon.Check className="text-primary" /> : <Icon.Copy />}
      </Button>
    );
  }
  return (
    <Button onClick={copy} variant="ghost" size="sm" className={className}>
      {done ? <Icon.Check data-icon="inline-start" /> : <Icon.Copy data-icon="inline-start" />}
      {done ? t("common.copied") : label}
    </Button>
  );
}
