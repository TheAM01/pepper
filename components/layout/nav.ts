import type { LucideIcon } from "lucide-react";
import { ClockIcon, ProjectsIcon, SettingsIcon, TodayIcon } from "@/components/ui/icons";

export type NavItem = { href: string; label: string; description: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/app", label: "Today", description: "Dashboard: start your day, track tasks, take breaks", icon: TodayIcon },
      { href: "/app/punchclocks", label: "Punchclocks", description: "History of every day: edit, export or import punchclocks", icon: ClockIcon },
      { href: "/app/projects", label: "Projects", description: "Manage project codes used to tag tasks", icon: ProjectsIcon },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/app/settings", label: "Settings", description: "Time zones, schedule, targets, pay days and preferences", icon: SettingsIcon }],
  },
];

export function isActive(href: string, pathname: string): boolean {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

/** Shared look for every row in the sidebar (links and footer buttons). */
export const sidebarItemClass =
  "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";
