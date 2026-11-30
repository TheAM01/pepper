import type { LucideIcon } from "lucide-react";
import { ClockIcon, ProjectsIcon, SettingsIcon, TodayIcon } from "@/components/ui/icons";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/app", label: "Today", icon: TodayIcon },
      { href: "/app/punchclocks", label: "Punchclocks", icon: ClockIcon },
      { href: "/app/projects", label: "Projects", icon: ProjectsIcon },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/app/settings", label: "Settings", icon: SettingsIcon }],
  },
];

export function isActive(href: string, pathname: string): boolean {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

/** Shared look for every row in the sidebar (links and footer buttons). */
export const sidebarItemClass =
  "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";
