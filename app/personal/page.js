"use client";

import { useState } from "react";
import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { Avatar } from "@/components/Brand";
import { AvatarUpload } from "@/components/AvatarUpload";
import { Icon } from "@/components/icons";
import { useBank } from "@/lib/store";
import { USER } from "@/lib/data";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { t } from "@/lib/i18n";

export default function PersonalPage() {
  const { state, actions } = useBank();
  const [edit, setEdit] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fields, setFields] = useState(() => ({
    name: state?.name || USER.name,
    email: state?.email || USER.email,
    avatar: state?.avatar || "",
    phone: USER.phone,
    address: USER.address,
    dob: USER.dob,
  }));

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  const save = () => {
    actions.updateCurrentProfile({
      name: fields.name.trim() || state.name,
      email: fields.email.trim() || state.email,
      avatar: fields.avatar.trim() || null,
    });
    setEdit(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Shell>
      <PageHeader
        title={t("acct.personalDetails")}
        subtitle={t("pers.subtitle")}
        right={
          <Button
            size="sm"
            variant={edit ? "default" : "outline"}
            className="rounded-full"
            onClick={() => (edit ? save() : setEdit(true))}
          >
            {edit ? t("common.save") : t("common.edit")}
          </Button>
        }
      />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">
        <div className="flex flex-col items-center py-4">
          <div className="relative">
            <Avatar name={fields.name} src={fields.avatar || null} size={88} />
            {edit && (
              <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                <Icon.User className="size-4" />
              </span>
            )}
          </div>
          <p translate="no" className="notranslate mt-3 text-lg font-semibold">{fields.name}</p>
          <Badge variant="secondary" className="mt-1">{state.tier || t("acct.personal")}</Badge>
          {edit && (
            <div className="mt-4 flex w-full justify-center">
              <AvatarUpload
                name={fields.name}
                value={fields.avatar}
                onChange={(v) => setFields((f) => ({ ...f, avatar: v }))}
                size={52}
              />
            </div>
          )}
        </div>

        {saved && (
          <Alert className="mb-3 animate-fade-in">
            <Icon.Check />
            <AlertTitle>{t("pers.saved")}</AlertTitle>
          </Alert>
        )}

        <FieldGroup className="gap-3">
          <FieldRow label={t("pers.fullName")} k="name" value={fields.name} edit={edit} onChange={setFields} icon={Icon.User} />
          <FieldRow label={t("pers.email")} k="email" value={fields.email} edit={edit} onChange={setFields} icon={Icon.Doc} />
          <FieldRow label={t("pers.phone")} k="phone" value={fields.phone} edit={edit} onChange={setFields} icon={Icon.Bell} />
          <FieldRow label={t("pers.address")} k="address" value={fields.address} edit={edit} onChange={setFields} icon={Icon.Building} />
          <FieldRow label={t("pers.dob")} k="dob" value={fields.dob} edit={edit} onChange={setFields} icon={Icon.Doc} />
        </FieldGroup>

        <p className="mt-5 text-center text-[11px] text-muted-foreground">
          {t("pers.legalNote")}
        </p>
      </main>
    </Shell>
  );
}

function FieldRow({ label, k, value, edit, onChange, icon: I }) {
  const id = `personal-${k}`;
  if (edit) {
    return (
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <InputGroup className="h-11 bg-card">
          <InputGroupAddon>
            <I />
          </InputGroupAddon>
          <InputGroupInput id={id} value={value} onChange={(e) => onChange((f) => ({ ...f, [k]: e.target.value }))} />
        </InputGroup>
      </Field>
    );
  }
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
          <I className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs text-muted-foreground">{label}</span>
          <span className="truncate text-sm font-medium">{value}</span>
        </div>
      </CardContent>
    </Card>
  );
}
