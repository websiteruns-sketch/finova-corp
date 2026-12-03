"use client";

import { useRef, useState } from "react";
import { Avatar } from "./Brand";
import { Icon } from "./icons";
import { downscaleToBlob, uploadPublic } from "@/lib/uploads";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";

export function AvatarUpload({ name = "", value, onChange, size = 64, dark = false }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(t("avatar.chooseImage"));
      return;
    }
    setError("");
    setBusy(true);
    try {
      const blob = await downscaleToBlob(file, 256);
      const url = await uploadPublic("avatars", blob, { contentType: "image/jpeg", ext: "jpg" });
      onChange(url);
    } catch (err) {
      setError(t("avatar.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} src={value || null} size={size} />
      <div>
        <input ref={inputRef} type="file" accept="image/*" onChange={pick} className="hidden" />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className={dark ? "bg-white/15 text-white hover:bg-white/25" : ""}
          >
            {busy && <Spinner data-icon="inline-start" />}
            {busy ? t("avatar.uploading") : value ? t("avatar.change") : t("avatar.upload")}
          </Button>
          {value && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onChange("")}
              className={dark ? "text-white/80 hover:bg-white/10 hover:text-white" : ""}
            >
              {t("avatar.remove")}
            </Button>
          )}
        </div>
        <p className={`mt-1 text-[11px] ${dark ? "text-white/60" : error ? "text-destructive" : "text-muted-foreground"}`}>
          {error || t("avatar.hint")}
        </p>
      </div>
    </div>
  );
}
