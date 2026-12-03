"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

// Numeric PIN entry. Calls onComplete(pin) once `length` digits are entered.
// Pass a changing `errorSignal` (e.g. an incrementing number) to clear + shake.
export function PinPad({
  length = 4,
  onComplete,
  errorSignal = 0,
  error = "",
  dark = false,
}) {
  const [digits, setDigits] = useState("");
  const [shake, setShake] = useState(false);
  const completedFor = useRef(-1);

  // Clear + shake whenever the parent reports a new error.
  useEffect(() => {
    if (errorSignal > 0) {
      setDigits("");
      setShake(true);
      const t = setTimeout(() => setShake(false), 420);
      return () => clearTimeout(t);
    }
  }, [errorSignal]);

  // Fire onComplete exactly once per full entry.
  useEffect(() => {
    if (digits.length === length && completedFor.current !== digits.length) {
      completedFor.current = length;
      onComplete?.(digits);
    }
    if (digits.length < length) completedFor.current = -1;
  }, [digits, length, onComplete]);

  const press = (d) =>
    setDigits((p) => (p.length < length ? p + d : p));
  const back = () => setDigits((p) => p.slice(0, -1));

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const dotOn = dark ? "bg-accent-400" : "bg-primary";
  const dotOff = dark ? "bg-white/25" : "bg-muted";
  const keyClass = `h-16 rounded-2xl text-2xl font-semibold ${
    dark ? "border-white/10 bg-white/10 text-white hover:bg-white/20 hover:text-white" : "bg-card"
  }`;

  return (
    <div className="flex flex-col items-center">
      <div className={`flex gap-3 ${shake ? "animate-shake" : ""}`}>
        {Array.from({ length }).map((_, i) => (
          <span
            key={i}
            className={`h-3.5 w-3.5 rounded-full transition-colors ${
              i < digits.length ? dotOn : dotOff
            }`}
          />
        ))}
      </div>

      <p
        role={error ? "alert" : undefined}
        className={`mt-4 h-5 text-sm font-medium ${dark ? "text-rose-200" : "text-destructive"}`}
      >
        {error || " "}
      </p>

      <div className="mt-2 grid w-full max-w-[280px] grid-cols-3 gap-3">
        {keys.map((k) => (
          <Button key={k} type="button" variant="outline" onClick={() => press(k)} className={keyClass}>
            {k}
          </Button>
        ))}
        <span aria-hidden />
        <Button type="button" variant="outline" onClick={() => press("0")} className={keyClass}>
          0
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={back}
          aria-label={t("common.delete")}
          className={`h-16 rounded-2xl [&_svg:not([class*='size-'])]:size-6 ${dark ? "text-white hover:bg-white/10 hover:text-white" : ""}`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 5H8L2 12l6 7h13a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Z" />
            <path d="m12 9 5 6M17 9l-5 6" />
          </svg>
        </Button>
      </div>
    </div>
  );
}
