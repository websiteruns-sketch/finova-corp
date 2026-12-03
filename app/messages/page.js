"use client";

import { useEffect, useRef, useState } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { Icon } from "@/components/icons";
import { Composer, MessageContent, ReadReceipt } from "@/components/Chat";
import { useBank } from "@/lib/store";
import { formatTime, dayLabel } from "@/lib/format";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";

export default function MessagesPage() {
  const { state, actions } = useBank();
  const endRef = useRef(null);

  // Mark support messages read on open.
  useEffect(() => {
    actions.markMessagesRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [state?.messages?.length]);

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  const messages = state.messages || [];

  // Group by day
  const groups = [];
  let lastDay = null;
  for (const m of messages) {
    const d = dayLabel(m.date);
    if (d !== lastDay) {
      groups.push({ day: d, items: [] });
      lastDay = d;
    }
    groups[groups.length - 1].items.push(m);
  }

  return (
    <Shell>
      <PageHeader
        title={t("nav.messages")}
        subtitle={t("msg.support")}
        right={
          <Badge variant="secondary">
            <Icon.Shield data-icon="inline-start" /> {t("msg.secure")}
          </Badge>
        }
      />
      <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto bg-muted/40 px-4 py-4">
        <Alert className="mb-3">
          <Icon.Shield />
          <AlertDescription>
            {t("msg.intro")}
          </AlertDescription>
        </Alert>

        {groups.map((g) => (
          <section key={g.day} className="flex flex-col gap-2">
            <div className="my-2 flex justify-center">
              <Badge variant="outline" className="bg-background">{g.day}</Badge>
            </div>
            {g.items.map((m) => (
              <ChatRow key={m.id} m={m} />
            ))}
          </section>
        ))}
        <div ref={endRef} />
      </main>

      <div className="pb-[max(0px,env(safe-area-inset-bottom))]">
        <Composer onSend={(payload) => actions.sendSupportMessage(payload)} />
      </div>
    </Shell>
  );
}

function ChatRow({ m }) {
  const mine = m.from === "user";
  return (
    <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && (
        <Avatar size="sm">
          <AvatarImage src="/people/advisor-1.jpg" alt={m.author || t("msg.support")} />
          <AvatarFallback>HS</AvatarFallback>
        </Avatar>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
          mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-card text-card-foreground ring-1 ring-foreground/10"
        }`}
      >
        {!mine && <p className="mb-0.5 text-[11px] font-semibold text-primary">{m.author || t("msg.support")}</p>}
        <MessageContent text={m.text} attachments={m.attachments} mine={mine} />
        <p className={`mt-1 flex items-center gap-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {formatTime(m.date)}
          {mine && <ReadReceipt read={m.read} />}
        </p>
      </div>
    </div>
  );
}
