"use client";

import { useTheme } from "@/lib/theme";
import { Icon } from "./icons";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/i18n";

// Light/dark switch. `labeled` renders it as a settings row. Stays unchecked
// until mounted to avoid a hydration flash.
export function ThemeToggle({ labeled = false, className = "" }) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  const switchEl = (
    <Switch
      checked={isDark}
      onCheckedChange={toggleTheme}
      aria-label={t("theme.toggle")}
      className={className}
    />
  );

  if (!labeled) return switchEl;

  return (
    <Item>
      <ItemMedia className="size-10 rounded-full bg-accent text-accent-foreground">
        {isDark ? <Icon.Moon className="size-5" /> : <Icon.Sun className="size-5" />}
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{t("theme.dark")}</ItemTitle>
        <ItemDescription className="text-xs">
          {isDark ? t("theme.on") : t("theme.off")}
        </ItemDescription>
      </ItemContent>
      <ItemActions>{switchEl}</ItemActions>
    </Item>
  );
}
