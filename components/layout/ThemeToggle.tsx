"use client";

import { mutate } from "swr";
import { MoonIcon, SunIcon, SystemThemeIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { SETTINGS_KEY, useSettings } from "@/hooks/useSettings";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import { applyTheme } from "@/lib/theme";
import type { SettingsDTO, Theme } from "@/types/api";
import { sidebarItemClass } from "./nav";

const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const META = {
  system: { label: "System theme", icon: SystemThemeIcon },
  light: { label: "Light theme", icon: SunIcon },
  dark: { label: "Dark theme", icon: MoonIcon },
} as const;

/** Cycles System → Light → Dark and saves the choice to settings. */
export function ThemeToggle({ rail }: { rail: boolean }) {
  const { data: settings } = useSettings();
  const theme = settings?.theme ?? "system";
  const { label, icon: Icon } = META[theme];

  const cycle = async () => {
    const next = NEXT[theme];
    applyTheme(next);
    const saved = await api.patch<SettingsDTO>(SETTINGS_KEY, { theme: next });
    await mutate(SETTINGS_KEY, saved, false);
  };

  return (
    <Tooltip side="right" content={`${label}. Click to switch to ${META[NEXT[theme]].label.toLowerCase()}.`}>
      <button
        type="button"
        onClick={cycle}
        disabled={!settings}
        className={cn(sidebarItemClass, rail && "md:justify-center md:px-0")}
      >
        <Icon className="size-[18px] shrink-0" />
        <span className={cn(rail && "md:sr-only")}>{label}</span>
      </button>
    </Tooltip>
  );
}
