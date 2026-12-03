"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminGate, AdminCard } from "@/components/AdminGate";
import { Icon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemGroup } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { adminApi } from "@/lib/adminApi";

const REFRESH_MS = 1000;

export default function AdminOtpPage() {
  return (
    <AdminGate>
      <OtpConsole />
    </AdminGate>
  );
}

function remaining(expiresAt) {
  return Math.max(0, new Date(expiresAt).getTime() - Date.now());
}
function mmss(ms) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function OtpConsole() {
  const [codes, setCodes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    const r = await adminApi("listOtps");
    if (r.ok) setCodes(r.codes.filter((c) => remaining(c.expires_at) > 0));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Re-render every second so the countdowns move and expired codes drop off.
  useEffect(() => {
    const t = setInterval(() => {
      tick((n) => n + 1);
      setCodes((cs) => cs.filter((c) => remaining(c.expires_at) > 0));
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  const generate = async () => {
    setBusy(true);
    setError("");
    const r = await adminApi("generateOtp");
    setBusy(false);
    if (!r.ok) {
      setError(r.error || "Could not generate a code.");
      return;
    }
    await load();
  };

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(""), 1500);
    } catch (e) {
      /* clipboard blocked — the code is on screen anyway */
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Button render={<Link href="/admin" />} nativeButton={false} variant="ghost" size="sm" className="self-start">
        <Icon.ArrowLeft data-icon="inline-start" /> All members
      </Button>

      <AdminCard
        title="Transfer verification codes"
        desc="Generate a one-time code that works for any member's transfer for 15 minutes, then expires. Read it out or send it in chat — the member enters it after their PIN."
        action={
          <Button onClick={generate} disabled={busy}>
            {busy ? <Spinner data-icon="inline-start" /> : <Icon.Plus data-icon="inline-start" />}
            {busy ? "Generating…" : "Generate code"}
          </Button>
        }
      >
        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {codes.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No active codes</EmptyTitle>
              <EmptyDescription>Generate one above — it stays valid for 15 minutes.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="gap-2">
            {codes.map((c) => {
              const ms = remaining(c.expires_at);
              const low = ms < 60 * 1000;
              return (
                <Item key={c.code} variant="muted" className="flex-wrap">
                  <ItemContent className="flex-row flex-wrap items-center gap-3">
                    <span className="tabular text-2xl font-semibold tracking-[0.3em]">{c.code}</span>
                    <Badge variant={low ? "destructive" : "secondary"} className="tabular">
                      expires in {mmss(ms)}
                    </Badge>
                  </ItemContent>
                  <ItemActions>
                    <Button size="sm" variant="outline" onClick={() => copy(c.code)}>
                      <Icon.Copy data-icon="inline-start" /> {copied === c.code ? "Copied ✓" : "Copy"}
                    </Button>
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        )}

        <p className="mt-4 text-xs text-muted-foreground">
          Any code shown here works right now. They apply to every member's transfer, so share a fresh one per request
          and let it expire rather than reusing an old one.
        </p>
      </AdminCard>
    </div>
  );
}
