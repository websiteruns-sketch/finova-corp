"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { Composer, MessageContent, ReadReceipt } from "./Chat";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { tRich } from "@/lib/trich";
import { Textarea } from "@/components/ui/textarea";
import { useBank } from "@/lib/store";
import { formatTime } from "@/lib/format";
import { BRAND } from "@/lib/data";
import { uploadSigned } from "@/lib/uploads";
import { t } from "@/lib/i18n";

/* ---------------------------------------------------------------
   Floating live-chat launcher, mounted once for the whole site.

   Two modes behind one bubble:
   · signed-in member — reads and writes their existing support thread
     through the store, so it stays in sync with the /messages page and
     the admin console, and updates over realtime.
   · visitor with no account — talks to /api/chat using a random id kept
     in localStorage, and polls while the panel is open.
---------------------------------------------------------------- */

const OPEN_EVENT = "mw:open-chat";

// Lets anywhere in the app open the chat — a "Forgot your PIN?" link on the
// lock screen, say. An event rather than context or a store, because the
// widget lives outside the app's provider tree (it renders on the lock and
// pending screens too) and this needs no plumbing through either.
export function openSupportChat() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

const VISITOR_KEY = "mw_visitor";
const POLL_MS = 6000;
// The bubble would sit on top of the mobile bottom nav on these routes.
const HAS_BOTTOM_NAV = ["/dashboard", "/stats", "/cards", "/history", "/account"];

function visitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch (e) {
    // Private mode with storage blocked — the chat still works for this
    // page view, it just won't be recognised on the next one.
    return `v_${Math.random().toString(36).slice(2)}`;
  }
}

export function ChatWidget() {
  const pathname = usePathname() || "/";
  const { hydrated, session, state, actions } = useBank();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  // The admin console has its own inbox, and /messages *is* the chat — no
  // launcher on either (it would also cover the composer's send button).
  if (!hydrated || pathname.startsWith("/admin") || pathname === "/messages") return null;

  const member = !!session && !!state;
  const liftAboveNav = HAS_BOTTOM_NAV.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <>
      {open && (
        <ChatPanel member={member} state={state} actions={actions} onClose={() => setOpen(false)} />
      )}
      {/* While the panel is open it covers the screen on mobile and carries its
          own X, so the launcher only shows on desktop. */}
      <Launcher
        open={open}
        onClick={() => setOpen((v) => !v)}
        unread={member ? (state?.messages || []).filter((m) => m.from === "admin" && !m.read).length : 0}
        liftAboveNav={liftAboveNav}
      />
    </>
  );
}

function Launcher({ open, onClick, unread, liftAboveNav }) {
  return (
    <Button
      onClick={onClick}
      aria-label={open ? t("chat.close") : t("chat.open")}
      size="icon-lg"
      className={`fixed right-4 z-60 size-14 rounded-full shadow-hero sm:right-6 [&_svg:not([class*='size-'])]:size-6 ${
        open ? "hidden sm:inline-flex" : ""
      } ${liftAboveNav ? "bottom-[104px] lg:bottom-6" : "bottom-5 sm:bottom-6"}`}
    >
      {open ? <Icon.Close /> : <Icon.Chat />}
      {!open && unread > 0 && (
        <Badge variant="destructive" className="absolute -top-0.5 -right-0.5 bg-destructive text-white ring-2 ring-background">
          {unread}
        </Badge>
      )}
    </Button>
  );
}

function ChatPanel({ member, state, actions, onClose }) {
  // Full screen on phones — a small floating card is cramped once you are
  // actually holding a conversation. On a desktop it docks bottom-right,
  // where a full-screen takeover would feel wrong.
  return (
    <div role="dialog" aria-label={t("chat.title")}  className="fixed inset-0 z-70 flex flex-col bg-background sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[640px] sm:max-h-[calc(100dvh-6rem)] sm:w-[400px] sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-pop">
      <Header onClose={onClose} />
      {member ? <MemberChat state={state} actions={actions} /> : <GuestChat />}
    </div>
  );
}

function Header({ onClose }) {
  return (
    <div className="flex items-center gap-3 bg-primary px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 text-primary-foreground sm:pt-3">
      <Avatar size="lg">
        <AvatarImage src="/people/advisor-1.jpg" alt="" />
        <AvatarFallback>HS</AvatarFallback>
        <AvatarBadge className="bg-emerald-400 ring-primary" />
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-sm font-semibold">{t("chat.support", { name: BRAND.short })}</p>
        <p className="text-[11px] text-primary-foreground/75">{t("chat.replies")}</p>
      </div>
      <Button
        onClick={onClose}
        aria-label={t("chat.close")}
        variant="ghost"
        size="icon-lg"
        className="size-10 rounded-full text-primary-foreground hover:bg-white/15 hover:text-primary-foreground [&_svg:not([class*='size-'])]:size-6"
      >
        <Icon.Close />
      </Button>
    </div>
  );
}

/* ---------- shared pieces ---------- */

function Thread({ messages, mineKey, emptyState, footer }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <>
      <div className="no-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto bg-muted/40 p-3">
        {messages.length === 0 && emptyState}
        {messages.map((m) => {
          const mine = m.from === mineKey;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                  mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-card text-card-foreground ring-1 ring-foreground/10"
                }`}
              >
                <MessageContent text={m.text} attachments={m.attachments} mine={mine} />
                <p className={`mt-1 flex items-center gap-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {formatTime(m.date)}
                  {mine && !String(m.id).startsWith("tmp_") && <ReadReceipt read={m.read} />}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {footer}
    </>
  );
}

const Greeting = ({ children }) => (
  <Alert className="mx-auto mt-4 max-w-[85%]">
    <AlertDescription className="text-center">{children}</AlertDescription>
  </Alert>
);

/* ---------- signed-in member ---------- */

function MemberChat({ state, actions }) {
  const messages = state?.messages || [];
  const markedRef = useRef(false);

  // Opening the panel counts as reading the thread.
  useEffect(() => {
    if (markedRef.current) return;
    markedRef.current = true;
    if (messages.some((m) => m.from === "admin" && !m.read)) actions.markMessagesRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Thread
      messages={messages}
      mineKey="user"
      emptyState={
        <Greeting>{state?.name ? t("chat.memberGreeting", { name: state.name.split(" ")[0] }) : t("chat.memberGreetingAnon")}</Greeting>
      }
      footer={<Composer placeholder={t("chat.messageSupport")} onSend={(payload) => actions.sendSupportMessage(payload)} />}
    />
  );
}

/* ---------- visitor with no account ---------- */

function GuestChat() {
  const [id] = useState(() => (typeof window === "undefined" ? "" : visitorId()));
  const [messages, setMessages] = useState([]);
  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState({ name: "", email: "" });
  const [pending, setPending] = useState(null); // first message, held until we have a name

  const call = useCallback(
    async (action, extra = {}) => {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, visitorId: id, ...extra }),
      });
      return res.json();
    },
    [id]
  );

  const sync = useCallback(async () => {
    try {
      const r = await call("sync");
      if (r.ok) {
        setThread(r.thread);
        setMessages(r.messages || []);
      }
    } catch (e) {
      /* offline — keep whatever is on screen */
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    if (!id) return;
    sync();
    const t = setInterval(sync, POLL_MS);
    return () => clearInterval(t);
  }, [id, sync]);

  const send = async (payload, who = details) => {
    const text = typeof payload === "string" ? payload : payload?.text || "";
    const attachments = typeof payload === "string" ? [] : payload?.attachments || [];
    if (!text.trim() && attachments.length === 0) return;
    // Optimistic bubble so the panel feels instant.
    const optimistic = {
      id: `tmp_${Date.now()}`,
      from: "guest",
      text,
      attachments,
      date: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);
    setError("");
    const r = await call("send", {
      text,
      attachments,
      name: who.name,
      email: who.email,
      page: window.location.pathname,
    });
    if (!r.ok) {
      setMessages((m) => m.filter((x) => x.id !== optimistic.id));
      setError(r.error || t("chat.sendFailed"));
      return;
    }
    sync();
  };

  // Visitors have no session, so uploads go through a server-issued signed URL.
  const guestUpload = useCallback(
    (data, opts) => uploadSigned("attachments", data, opts, (ext) => call("uploadUrl", { ext })),
    [call]
  );

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Spinner /> {t("chat.connecting")}
      </div>
    );
  }

  // First-time visitor: collect a name before the message goes anywhere, so
  // support knows who they're replying to.
  if (!thread) {
    return (
      <IntroForm
        details={details}
        setDetails={setDetails}
        pending={pending}
        setPending={setPending}
        onStart={(text, who) => {
          setThread({ id: "pending", name: who.name });
          send(text, who);
        }}
      />
    );
  }

  return (
    <Thread
      messages={messages}
      mineKey="guest"
      emptyState={<Greeting>{t("chat.askAnything")}</Greeting>}
      footer={
        <>
          {error && (
            <Alert variant="destructive" className="rounded-none border-x-0 border-b-0">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Composer placeholder={t("chat.typeMessage")} upload={guestUpload} onSend={(payload) => send(payload)} />
        </>
      }
    />
  );
}

function IntroForm({ details, setDetails, pending, setPending, onStart }) {
  const set = (k, v) => setDetails((d) => ({ ...d, [k]: v }));
  const ready = details.name.trim().length > 1 && (pending || "").trim().length > 0;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-muted/40 p-4">
      <Greeting>{t("chat.guestGreeting", { bank: BRAND.name })}</Greeting>

      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onStart(pending.trim(), details);
        }}
      >
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="guest-name">{t("chat.yourName")}</FieldLabel>
            <Input id="guest-name" value={details.name} onChange={(e) => set("name", e.target.value)} placeholder="Jane Cooper" className="h-10 bg-card" />
          </Field>
          <Field>
            <FieldLabel htmlFor="guest-email">{t("chat.email")}</FieldLabel>
            <Input id="guest-email" type="email" value={details.email} onChange={(e) => set("email", e.target.value)} placeholder="jane@email.com" className="h-10 bg-card" />
            <FieldDescription>{t("chat.emailHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="guest-msg">{t("chat.howHelp")}</FieldLabel>
            <Textarea
              id="guest-msg"
              value={pending || ""}
              onChange={(e) => setPending(e.target.value)}
              rows={3}
              placeholder={t("chat.helpPlaceholder")}
              className="resize-none bg-card"
            />
          </Field>
          <Button type="submit" size="lg" disabled={!ready} className="h-11 w-full">
            {t("chat.start")}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            {tRich("chat.alreadyMember", {
              signin: (
                <a href="/login" className="font-semibold text-primary">
                  {t("chat.signIn")}
                </a>
              ),
            })}
          </p>
        </FieldGroup>
      </form>
    </div>
  );
}
