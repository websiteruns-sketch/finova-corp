"use client";

import { Shell } from "@/components/Shell";
import { PageHeader } from "@/components/Header";
import { Icon } from "@/components/icons";
import { useBank } from "@/lib/store";
import { relativeTime, dayLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { t } from "@/lib/i18n";

const TYPE_STYLE = {
  credit: { icon: Icon.Receive, tint: "bg-primary/10 text-primary" },
  debit: { icon: Icon.Send, tint: "bg-muted text-foreground" },
  security: { icon: Icon.Shield, tint: "bg-destructive/10 text-destructive" },
  card: { icon: Icon.Card, tint: "bg-muted text-foreground" },
  info: { icon: Icon.Bell, tint: "bg-accent text-accent-foreground" },
};

export default function NotificationsPage() {
  const { state, actions } = useBank();

  if (!state)
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="size-6 text-primary" />
        </div>
      </Shell>
    );

  const notes = [...state.notifications].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  const unread = notes.filter((n) => !n.read).length;

  // group by day
  const groups = [];
  const map = new Map();
  for (const n of notes) {
    const key = dayLabel(n.date);
    if (!map.has(key)) {
      map.set(key, []);
      groups.push(key);
    }
    map.get(key).push(n);
  }

  return (
    <Shell>
      <PageHeader
        title={t("acct.notifications")}
        subtitle={unread ? t("notif.unread", { n: unread }) : t("notif.caughtUp")}
        right={
          unread ? (
            <Button variant="outline" size="sm" className="rounded-full" onClick={actions.markNotificationsRead}>
              {t("notif.markAll")}
            </Button>
          ) : null
        }
      />
      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">
        {notes.length === 0 && (
          <Empty className="mt-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon.Bell />
              </EmptyMedia>
              <EmptyTitle>{t("notif.none")}</EmptyTitle>
              <EmptyDescription>{t("notif.noneBody")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {groups.map((day) => (
          <section key={day} className="mt-4 flex flex-col gap-2 first:mt-2">
            <h2 className="px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{day}</h2>
            <ItemGroup className="gap-2">
              {map.get(day).map((n) => {
                const s = TYPE_STYLE[n.type] || TYPE_STYLE.info;
                const I = s.icon;
                return (
                  <Item
                    key={n.id}
                    render={<button type="button" onClick={() => actions.markNotificationRead(n.id)} />}
                    variant={n.read ? "outline" : "muted"}
                    className={`w-full text-left ${n.read ? "bg-card" : "border-primary/20 bg-accent/60"}`}
                  >
                    <ItemMedia className={`size-10 self-start rounded-full ${s.tint}`}>
                      <I className="size-5" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>
                        {n.title}
                        {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label={t("notif.unreadDot")} />}
                      </ItemTitle>
                      <ItemDescription className="text-xs">{n.body}</ItemDescription>
                      <span className="text-[11px] text-muted-foreground">{relativeTime(n.date)}</span>
                    </ItemContent>
                  </Item>
                );
              })}
            </ItemGroup>
          </section>
        ))}
      </main>
    </Shell>
  );
}
