"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AdminGate } from "@/components/AdminGate";
import { Avatar } from "@/components/Brand";
import { Composer, MessageContent, ReadReceipt } from "@/components/Chat";
import { Icon } from "@/components/icons";
import { adminApi } from "@/lib/adminApi";
import { formatTime, relativeTime } from "@/lib/format";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "awaiting", label: "Needs reply" },
  { id: "guest", label: "Visitors" },
  { id: "member", label: "Members" },
];

const REFRESH_MS = 10000;

export default function AdminInboxPage() {
  return (
    <AdminGate>
      <Inbox />
    </AdminGate>
  );
}

function Inbox() {
  const [threads, setThreads] = useState(null);
  const [awaiting, setAwaiting] = useState(0);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null); // { kind, id }
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const r = await adminApi("listThreads");
    if (r.ok) {
      setThreads(r.threads);
      setAwaiting(r.awaiting);
      setError("");
    } else {
      setError(r.error || "Could not load conversations.");
      setThreads([]);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const list = (threads || []).filter((t) =>
    filter === "all" ? true : filter === "awaiting" ? t.awaitingReply : t.kind === filter
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="text-xl font-semibold tracking-tight">Support inbox</h1>
          <p className="text-sm text-muted-foreground">Live chat from members and from visitors who don't have an account.</p>
        </div>
        {awaiting > 0 && <Badge variant="outline">{awaiting} awaiting reply</Badge>}
      </div>

      <ToggleGroup value={[filter]} onValueChange={(v) => v.length && setFilter(v[0])} variant="outline" size="sm" spacing={2} className="flex-wrap">
        {FILTERS.map((f) => {
          const count =
            f.id === "all"
              ? (threads || []).length
              : f.id === "awaiting"
              ? (threads || []).filter((t) => t.awaitingReply).length
              : (threads || []).filter((t) => t.kind === f.id).length;
          return (
            <ToggleGroupItem key={f.id} value={f.id}>
              {f.label} ({count})
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Card className="gap-0 py-0">
          {threads === null ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyDescription>Nothing here yet.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="no-scrollbar flex max-h-[70vh] flex-col overflow-y-auto">
              {list.map((t) => {
                const active = selected?.kind === t.kind && selected?.id === t.id;
                return (
                  <li key={`${t.kind}-${t.id}`} className="border-b last:border-b-0">
                    <Item
                      render={<button type="button" onClick={() => setSelected({ kind: t.kind, id: t.id })} />}
                      aria-current={active || undefined}
                      className={`w-full items-start rounded-none text-left ${active ? "bg-accent" : "hover:bg-muted/60"}`}
                    >
                      <ItemMedia>
                        {t.kind === "member" ? (
                          <Avatar name={t.name} src={t.avatar} size={38} />
                        ) : (
                          <span className="grid size-[38px] place-items-center rounded-full bg-muted text-muted-foreground">
                            <Icon.User className="size-5" />
                          </span>
                        )}
                      </ItemMedia>
                      <ItemContent className="min-w-0 gap-0.5">
                        <ItemTitle className="w-full">
                          <span className="truncate">{t.name}</span>
                          <KindBadge kind={t.kind} />
                        </ItemTitle>
                        <ItemDescription className="truncate text-xs">
                          {t.lastFrom === "admin" && "You: "}
                          {t.lastText || "No messages yet"}
                        </ItemDescription>
                        <span className="text-[11px] text-muted-foreground">
                          {relativeTime(t.lastAt)}
                          {t.kind === "guest" && t.status === "closed" && " · closed"}
                        </span>
                      </ItemContent>
                      {t.awaitingReply && (
                        <ItemActions>
                          <span className="mt-1 size-2.5 rounded-full bg-primary" title="Awaiting reply" aria-label="Awaiting reply" />
                        </ItemActions>
                      )}
                    </Item>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="gap-0 py-0">
          {selected ? (
            <ThreadView
              key={`${selected.kind}-${selected.id}`}
              selected={selected}
              onChanged={load}
              onDeleted={() => {
                setSelected(null);
                load();
              }}
            />
          ) : (
            <Empty className="min-h-[320px]">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Icon.Chat />
                </EmptyMedia>
                <EmptyDescription>Pick a conversation to read and reply.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </Card>
      </div>
    </div>
  );
}

function KindBadge({ kind }) {
  return (
    <Badge variant={kind === "member" ? "secondary" : "outline"} className="h-4 shrink-0 px-1.5 text-[10px] tracking-wide uppercase">
      {kind === "member" ? "Member" : "Visitor"}
    </Badge>
  );
}

function ThreadView({ selected, onChanged, onDeleted }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  const load = useCallback(async () => {
    const r = await adminApi("getThread", { kind: selected.kind, id: selected.id });
    if (r.ok) setData(r);
    else setError(r.error || "Could not open that conversation.");
  }, [selected.kind, selected.id]);

  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [data?.messages?.length]);

  const reply = async (payload) => {
    const text = typeof payload === "string" ? payload : payload?.text || "";
    const attachments = typeof payload === "string" ? [] : payload?.attachments || [];
    const r =
      selected.kind === "guest"
        ? await adminApi("replyGuest", { threadId: selected.id, text, attachments })
        : await adminApi("sendMessage", { userId: selected.id, text, attachments });
    if (!r.ok) {
      setError(r.error || "Could not send that reply.");
      return;
    }
    setError("");
    await load();
    onChanged?.();
  };

  const setStatus = async (status) => {
    await adminApi("setGuestThreadStatus", { threadId: selected.id, status });
    await load();
    onChanged?.();
  };

  const [deleting, setDeleting] = useState(false);
  const deleteThread = async () => {
    setDeleting(true);
    const r = await adminApi("deleteThread", { kind: selected.kind, id: selected.id, confirm: true });
    if (!r.ok) {
      setError(r.error || "Could not delete that conversation.");
      setDeleting(false);
      return;
    }
    onDeleted?.();
  };

  if (error && !data)
    return (
      <Alert variant="destructive" className="m-4 w-auto">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  if (!data)
    return (
      <div className="grid min-h-[320px] place-items-center">
        <Spinner className="size-6 text-primary" />
      </div>
    );

  const { thread, messages } = data;
  const theirKey = thread.kind === "guest" ? "guest" : "user";

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b p-4">
        {thread.kind === "member" ? (
          <Avatar name={thread.name} src={thread.avatar} size={40} />
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Icon.User className="size-5" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold">{thread.name}</p>
            <KindBadge kind={thread.kind} />
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {thread.email || "No email given"}
            {thread.kind === "guest" && thread.page ? ` · started on ${thread.page}` : ""}
          </p>
        </div>
        {thread.kind === "member" ? (
          <Button render={<Link href={`/admin/${thread.userId}`} />} nativeButton={false} variant="outline" size="sm">
            Open member
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setStatus(thread.status === "closed" ? "open" : "closed")}>
            {thread.status === "closed" ? "Reopen" : "Mark resolved"}
          </Button>
        )}
        {/* Deliberately understated: deleting a conversation is rare and
            destructive, so it shouldn't compete with the everyday controls. */}
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete conversation"
                title="Delete this entire conversation"
                className="text-muted-foreground/60 hover:bg-destructive/10 hover:text-destructive"
              />
            }
          >
            <Icon.Trash />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
              <AlertDialogDescription>
                Every message with {thread.name || "this person"} is erased and this cannot be undone. The member's account
                and transactions are untouched.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={deleteThread} disabled={deleting}>
                {deleting && <Spinner data-icon="inline-start" />}
                Delete conversation
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {thread.kind === "guest" && (
        <Alert className="rounded-none border-x-0 border-t-0">
          <Icon.User />
          <AlertDescription>
            This person doesn't have an account — they're chatting from the website. Nothing you say here reaches an
            account, and they can't see balances or transfers.
          </AlertDescription>
        </Alert>
      )}

      <div className="no-scrollbar flex max-h-[52vh] flex-1 flex-col gap-2 overflow-y-auto bg-muted/40 p-3">
        {messages.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No messages yet.</p>}
        {messages.map((m) => {
          const mine = m.from === "admin";
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                  mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-card text-card-foreground ring-1 ring-foreground/10"
                }`}
              >
                <p className="mb-0.5 text-[11px] font-semibold opacity-80">
                  {mine ? "You (Support)" : m.author || thread.name}
                </p>
                <MessageContent text={m.text} attachments={m.attachments} mine={mine} />
                <p className={`mt-1 flex items-center gap-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {formatTime(m.date)}
                  {mine && <ReadReceipt read={m.read} />}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-none border-x-0">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="overflow-hidden">
        <Composer
          placeholder={thread.kind === "guest" ? "Reply to this visitor…" : "Message this member…"}
          onSend={reply}
        />
      </div>
    </div>
  );
}
