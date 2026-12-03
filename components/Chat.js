"use client";

import { useRef, useState } from "react";
import { Icon } from "./icons";
import { downscaleToBlob, uploadPublic } from "@/lib/uploads";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { t } from "@/lib/i18n";

const uid = () => Math.random().toString(36).slice(2, 9);
const MAX_FILE = 10 * 1024 * 1024; // 10 MB
const extOf = (name) => {
  const m = /\.([a-z0-9]+)$/i.exec(name || "");
  return m ? m[1].toLowerCase() : "bin";
};

function humanSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/* ---------- Message rendering (safe markdown-lite) ---------- */
const INLINE = [
  { re: /`([^`]+)`/, tag: "code" },
  { re: /\*\*([^*]+)\*\*/, tag: "strong" },
  { re: /\+\+([^+]+)\+\+/, tag: "u" },
  { re: /~~([^~]+)~~/, tag: "del" },
  { re: /_([^_]+)_/, tag: "em" },
  { re: /\[([^\]]+)\]\(([^)]+)\)/, tag: "a" },
];

function renderInline(text, keyPrefix) {
  const nodes = [];
  let remaining = text;
  let i = 0;
  while (remaining) {
    let best = null;
    for (const p of INLINE) {
      const m = p.re.exec(remaining);
      if (m && (best === null || m.index < best.m.index)) best = { p, m };
    }
    if (!best) {
      nodes.push(remaining);
      break;
    }
    const { p, m } = best;
    if (m.index > 0) nodes.push(remaining.slice(0, m.index));
    const key = `${keyPrefix}-${i++}`;
    if (p.tag === "a") {
      const href = /^https?:\/\//.test(m[2]) ? m[2] : `https://${m[2]}`;
      nodes.push(
        <a key={key} href={href} target="_blank" rel="noreferrer" className="underline">
          {m[1]}
        </a>
      );
    } else if (p.tag === "code") {
      nodes.push(
        <code key={key} className="rounded bg-black/15 px-1 py-0.5 text-[0.85em]">
          {m[1]}
        </code>
      );
    } else {
      const Tag = p.tag;
      nodes.push(<Tag key={key}>{m[1]}</Tag>);
    }
    remaining = remaining.slice(m.index + m[0].length);
  }
  return nodes;
}

// Delivery state on your own messages: one tick sent, two ticks read. Shown
// only on messages you sent — nobody needs a receipt on what they received.
export function ReadReceipt({ read, className = "" }) {
  return (
    <span
      className={`inline-flex items-center ${className}`}
      title={read ? t("chat.read") : t("chat.sent")}
      aria-label={read ? t("chat.read") : t("chat.sent")}
    >
      <svg viewBox="0 0 20 12" className="h-3 w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 6.5 5 10l6.5-8" />
        {read && <path d="M8 10l6.5-8" />}
      </svg>
    </span>
  );
}

export function MessageContent({ text, attachments = [], mine = false }) {
  const lines = (text || "").split("\n");
  const blocks = [];
  let list = null;
  lines.forEach((ln) => {
    if (/^\s*[-*]\s+/.test(ln)) {
      if (!list) {
        list = [];
        blocks.push({ type: "ul", items: list });
      }
      list.push(ln.replace(/^\s*[-*]\s+/, ""));
    } else {
      list = null;
      blocks.push({ type: "p", text: ln });
    }
  });

  const images = attachments.filter((a) => a.kind === "image");
  const files = attachments.filter((a) => a.kind !== "image");

  return (
    <div>
      {text && (
        <div className="flex flex-col gap-1 leading-relaxed">
          {blocks.map((b, i) =>
            b.type === "ul" ? (
              <ul key={i} className="flex list-disc flex-col gap-0.5 pl-5">
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it, `${i}-${j}`)}</li>
                ))}
              </ul>
            ) : b.text.trim() === "" ? (
              <div key={i} className="h-2" />
            ) : (
              <p key={i}>{renderInline(b.text, String(i))}</p>
            )
          )}
        </div>
      )}

      {images.length > 0 && (
        <div className={`grid gap-1.5 ${images.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${text ? "mt-2" : ""}`}>
          {images.map((a) => (
            <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="block">
              <img src={a.url} alt={a.name} className="max-h-52 w-full rounded-lg object-cover" />
            </a>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className={`flex flex-col gap-1.5 ${text || images.length ? "mt-2" : ""}`}>
          {files.map((a) => (
            <a
              key={a.id}
              href={a.url}
              download={a.name}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs ${
                mine ? "bg-primary-foreground/15" : "bg-muted"
              }`}
            >
              <Icon.Doc className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-semibold">{a.name}</span>
              <span className="shrink-0 opacity-70">{humanSize(a.size)}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Composer with formatting toolbar + attachments ---------- */
const TOOLS = [
  { labelKey: "chat.bold", icon: "B", cls: "font-semibold tracking-tight", wrap: ["**", "**"] },
  { labelKey: "chat.italic", icon: "I", cls: "italic", wrap: ["_", "_"] },
  { labelKey: "chat.underline", icon: "U", cls: "underline", wrap: ["++", "++"] },
  { labelKey: "chat.strike", icon: "S", cls: "line-through", wrap: ["~~", "~~"] },
  { labelKey: "chat.code", icon: "</>", cls: "text-[11px] font-mono", wrap: ["`", "`"] },
  { labelKey: "chat.link", icon: "🔗", cls: "", wrap: ["[", "](https://)"] },
];

// `upload` lets a caller supply its own uploader. The default writes straight
// to the public bucket with the signed-in user's credentials; the guest chat
// passes one that goes through a server-issued signed URL instead, because
// visitors aren't authenticated and the bucket refuses anonymous writes.
const defaultUpload = (data, opts) => uploadPublic("attachments", data, opts);

export function Composer({ onSend, placeholder, dark = false, upload = defaultUpload }) {
  placeholder = placeholder || t("chat.typeMessage");
  const [text, setText] = useState("");
  const [atts, setAtts] = useState([]);
  const [busy, setBusy] = useState(false);
  const taRef = useRef(null);
  const imgRef = useRef(null);
  const fileRef = useRef(null);

  const wrap = (before, after) => {
    const ta = taRef.current;
    if (!ta) return;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const sel = text.slice(s, e) || "text";
    const next = text.slice(0, s) + before + sel + after + text.slice(e);
    setText(next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = s + before.length;
      ta.setSelectionRange(pos, pos + sel.length);
    });
  };

  const bulletLine = () => {
    const ta = taRef.current;
    if (!ta) return;
    const s = ta.selectionStart;
    const lineStart = text.lastIndexOf("\n", s - 1) + 1;
    const next = text.slice(0, lineStart) + "- " + text.slice(lineStart);
    setText(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + 2, s + 2);
    });
  };

  const addImages = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    try {
      const next = [];
      for (const f of files) {
        if (!f.type.startsWith("image/")) continue;
        const blob = await downscaleToBlob(f, 1200);
        const url = await upload(blob, { contentType: "image/jpeg", ext: "jpg" });
        next.push({ id: uid(), kind: "image", name: f.name, mime: "image/jpeg", size: blob.size, url });
      }
      setAtts((a) => [...a, ...next]);
    } catch (err) {
      alert(t("chat.uploadFailed"));
    } finally {
      setBusy(false);
    }
  };

  const addFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    try {
      const next = [];
      for (const f of files) {
        if (f.size > MAX_FILE) {
          alert(t("chat.tooBig", { name: f.name }));
          continue;
        }
        const url = await upload(f, { contentType: f.type || "application/octet-stream", ext: extOf(f.name) });
        next.push({ id: uid(), kind: "file", name: f.name, mime: f.type, size: f.size, url });
      }
      setAtts((a) => [...a, ...next]);
    } catch (err) {
      alert(t("chat.uploadFailed"));
    } finally {
      setBusy(false);
    }
  };

  const removeAtt = (id) => setAtts((a) => a.filter((x) => x.id !== id));

  const send = () => {
    if (!text.trim() && atts.length === 0) return;
    onSend({ text: text.trim(), attachments: atts });
    setText("");
    setAtts([]);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const tone = dark ? "text-white/80 hover:bg-white/10 hover:text-white" : "";

  return (
    <div className={`border-t p-3 ${dark ? "border-white/10 bg-transparent" : "bg-background"}`}>
      <InputGroup className={`h-auto rounded-2xl ${dark ? "border-white/15 bg-white/5 text-white" : "bg-card"}`}>
        {/* toolbar */}
        <InputGroupAddon align="block-start" className="gap-0.5 border-b">
          {TOOLS.map((tool) => (
            <InputGroupButton
              key={tool.labelKey}
              size="icon-sm"
              title={t(tool.labelKey)}
              aria-label={t(tool.labelKey)}
              onClick={() => wrap(tool.wrap[0], tool.wrap[1])}
              className={`min-w-8 px-1.5 ${tool.cls} ${tone}`}
            >
              {tool.icon}
            </InputGroupButton>
          ))}
          <InputGroupButton size="icon-sm" title={t("chat.list")} aria-label={t("chat.list")} onClick={bulletLine} className={tone}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M8 6h12M8 12h12M8 18h12" />
              <circle cx="4" cy="6" r="1" fill="currentColor" />
              <circle cx="4" cy="12" r="1" fill="currentColor" />
              <circle cx="4" cy="18" r="1" fill="currentColor" />
            </svg>
          </InputGroupButton>
          <Separator orientation="vertical" className="mx-1 h-5" />
          <InputGroupButton size="icon-sm" title={t("chat.attachImage")} aria-label={t("chat.attachImage")} onClick={() => imgRef.current?.click()} className={tone}>
            <Icon.Image />
          </InputGroupButton>
          <InputGroupButton size="icon-sm" title={t("chat.attachFile")} aria-label={t("chat.attachFile")} onClick={() => fileRef.current?.click()} className={tone}>
            <Icon.Paperclip />
          </InputGroupButton>
        </InputGroupAddon>

        <InputGroupTextarea
          ref={taRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={busy ? t("chat.attaching") : placeholder}
          aria-label={t("chat.message")}
          className={`max-h-32 min-h-11 px-3 ${dark ? "placeholder:text-white/50" : ""}`}
        />

        <InputGroupAddon align="block-end" className="justify-between">
          {/* attachment previews */}
          <div className="flex min-w-0 flex-wrap gap-2">
            {atts.map((a) => (
              <div key={a.id} className="relative">
                {a.kind === "image" ? (
                  <img src={a.url} alt={a.name} className="size-14 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-14 w-32 flex-col justify-center rounded-lg bg-muted px-2 text-foreground">
                    <Icon.Doc className="size-4 text-muted-foreground" />
                    <span className="mt-1 truncate text-[11px] font-medium">{a.name}</span>
                    <span className="text-[10px] text-muted-foreground">{humanSize(a.size)}</span>
                  </div>
                )}
                <Button
                  onClick={() => removeAtt(a.id)}
                  aria-label={t("chat.remove", { name: a.name })}
                  size="icon-xs"
                  variant="secondary"
                  className="absolute -top-1.5 -right-1.5 size-5 rounded-full shadow"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </Button>
              </div>
            ))}
          </div>
          <InputGroupButton
            onClick={send}
            disabled={!text.trim() && atts.length === 0}
            aria-label={t("chat.send")}
            variant="default"
            size="icon-sm"
            className="ml-auto size-9 shrink-0 rounded-full"
          >
            <Icon.Send2 />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      <input ref={imgRef} type="file" accept="image/*" multiple onChange={addImages} className="hidden" />
      <input ref={fileRef} type="file" multiple onChange={addFiles} className="hidden" />
    </div>
  );
}
