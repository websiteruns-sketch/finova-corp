"use client";

import { useState } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { Sheet } from "@/components/Sheet";
import { Icon } from "@/components/icons";
import { CopyButton } from "@/components/CopyButton";
import { useBank } from "@/lib/store";
import { BRAND } from "@/lib/data";
import { formatMoney, currencySymbol } from "@/lib/format";
import { AccountPicker } from "@/components/AccountPicker";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Separator } from "@/components/ui/separator";
import { t } from "@/lib/i18n";

export default function ReceivePage() {
  const { state, actions } = useBank();
  const [accId, setAccId] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [sent, setSent] = useState(false);

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  const acc = state.accounts.find((a) => a.id === accId) || state.accounts[0];

  return (
    <Shell>
      <PageHeader title={t("recv.title")} subtitle={t("recv.subtitle")} />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">
        {/* account switcher */}
        <AccountPicker accounts={state.accounts} value={acc.id} onChange={setAccId} show="currency" className="mt-1" />

        {/* QR */}
        <Card className="mt-5 items-center rounded-3xl text-center">
          <CardContent className="flex flex-col items-center gap-0.5">
            <QRPlaceholder />
            <p translate="no" className="notranslate mt-4 text-sm font-semibold">{state.name}</p>
            <p className="text-xs text-muted-foreground">{BRAND.name} · {acc.label}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("recv.scan")}</p>
          </CardContent>
        </Card>

        {/* details */}
        <Card className="mt-5">
          <CardContent className="flex flex-col">
            {[
              [t("acct.holder"), state.name],
              [t("acct.number"), acc.number, true],
              acc.routing && [t("acct.routing"), acc.routing, true],
              acc.iban && [t("acct.iban"), acc.iban, true],
              acc.sortCode && [t("acct.sortCode"), acc.sortCode, true],
              [t("acct.bankName"), BRAND.name],
              [t("acct.swift"), BRAND.swift, true],
              [t("acct.bankAddress"), BRAND.bankAddress],
            ]
              .filter(Boolean)
              .map(([label, value, mono], i) => (
                <div key={label}>
                  {i > 0 && <Separator />}
                  <DetailRow label={label} value={value} mono={mono} />
                </div>
              ))}
          </CardContent>
        </Card>

        {/* actions */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button size="lg" className="h-12 rounded-xl" onClick={() => { setSent(false); setRequesting(true); }}>
            <Icon.Receive data-icon="inline-start" /> {t("recv.request")}
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-12 rounded-xl"
            onClick={() => {
              const text = `${t("recv.shareText", { name: state.name, bank: BRAND.name })}\n${t("recv.shareAccount")}: ${acc.number}${acc.routing ? `\n${t("recv.shareRouting")}: ${acc.routing}` : ""}${acc.iban ? `\nIBAN: ${acc.iban}` : ""}\nSWIFT: ${BRAND.swift}`;
              if (navigator.share) navigator.share({ title: t("recv.shareTitle"), text }).catch(() => {});
              else navigator.clipboard?.writeText(text);
            }}
          >
            <Icon.Share data-icon="inline-start" /> {t("recv.share")}
          </Button>
        </div>
      </main>

      <RequestSheet
        open={requesting}
        acc={acc}
        sent={sent}
        onClose={() => setRequesting(false)}
        onSubmit={(from, amount) => {
          actions.requestMoney({ accountId: acc.id, from, amount });
          setSent(true);
        }}
      />
    </Shell>
  );
}

function QRPlaceholder() {
  // Deterministic faux-QR grid.
  const cells = [];
  for (let i = 0; i < 121; i++) {
    const on = (i * 37 + ((i * i) % 7)) % 3 !== 0;
    cells.push(on);
  }
  return (
    // Fixed white/black regardless of theme — real-world QR codes need
    // dark-on-light contrast, so this never inverts in dark mode.
    <div className="relative rounded-2xl bg-white p-3 ring-1 ring-surface-sunken">
      <div className="grid grid-cols-11 gap-[3px]">
        {cells.map((on, i) => (
          <span
            key={i}
            className={`h-[9px] w-[9px] rounded-[2px] ${on ? "bg-ink" : "bg-transparent"}`}
          />
        ))}
      </div>
      {/* finder squares */}
      {["left-2 top-2", "right-2 top-2", "left-2 bottom-2"].map((pos) => (
        <span key={pos} className={`absolute ${pos} h-7 w-7 rounded-md border-[3px] border-ink bg-white`}>
          <span className="absolute inset-1.5 rounded-sm bg-ink" />
        </span>
      ))}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Icon.Bolt className="h-5 w-5" />
        </span>
      </span>
    </div>
  );
}

function DetailRow({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={`truncate text-sm font-medium ${mono ? "tabular" : ""}`}>{value}</span>
      </div>
      <CopyButton value={value} compact />
    </div>
  );
}

function RequestSheet({ open, acc, sent, onClose, onSubmit }) {
  const [from, setFrom] = useState("");
  const [amount, setAmount] = useState("");
  const sym = currencySymbol(acc.currency);
  const valid = from.trim() && Number(amount) > 0;
  return (
    <Sheet open={open} onClose={onClose} title={sent ? "" : t("recv.requestPayment")}>
      {sent ? (
        <div className="flex animate-fade-in flex-col items-center py-6 text-center">
          <span className="grid size-16 animate-check-pop place-items-center rounded-full bg-primary text-primary-foreground">
            <Icon.Check className="size-8" strokeWidth={3} />
          </span>
          <p className="mt-4 text-lg font-semibold">{t("recv.requestSent")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("recv.willBeNotified", { from, amount: formatMoney(Number(amount), acc.currency) })}
          </p>
          <Button size="lg" className="mt-6 h-12 w-full rounded-xl" onClick={onClose}>
            {t("common.done")}
          </Button>
        </div>
      ) : (
        <form
          className="pb-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) onSubmit(from, amount);
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="req-from">{t("recv.requestFrom")}</FieldLabel>
              <Input id="req-from" value={from} onChange={(e) => setFrom(e.target.value)} placeholder={t("recv.fromPlaceholder")} className="h-11" />
            </Field>
            <Field>
              <FieldLabel htmlFor="req-amount">{t("recv.amount", { currency: acc.currency })}</FieldLabel>
              <InputGroup className="h-12">
                <InputGroupAddon>
                  <InputGroupText className="text-lg font-semibold">{sym}</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="req-amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="0.00"
                  className="tabular text-lg font-semibold"
                />
              </InputGroup>
            </Field>
            <Button type="submit" size="lg" disabled={!valid} className="h-12 w-full rounded-xl">
              {t("recv.sendRequest")}
            </Button>
          </FieldGroup>
        </form>
      )}
    </Sheet>
  );
}
