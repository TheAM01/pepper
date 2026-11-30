"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { IconButton } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { CloseIcon, CollapseIcon, ExpandIcon } from "@/components/ui/icons";
import { cn } from "@/lib/client/cn";
import { isActive, NAV, sidebarItemClass, type NavItem } from "./nav";
import { LogoutButton } from "./LogoutButton";
import { useSidebar } from "./SidebarContext";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

/**
 * Brand panel with its own palette (--sidebar-*). Fixed on desktop with a
 * collapsible icon rail; a slide-in drawer on mobile.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();

  // Close the drawer after navigating.
  useEffect(() => setMobileOpen(false), [pathname, setMobileOpen]);

  // On mobile the drawer always shows labels.
  const rail = collapsed && !mobileOpen;

  return (
    <>
      <div
        aria-hidden
        onClick={() => setMobileOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm transition-opacity md:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          collapsed && "md:w-[72px]",
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center border-b border-sidebar-border px-5", rail && "md:justify-center md:px-0")}>
          <Wordmark compact={rail} className="text-sidebar-accent-foreground" />
          <IconButton
            label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="ml-auto text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:hidden"
          >
            <CloseIcon />
          </IconButton>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {NAV.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className={cn("px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60", rail && "md:sr-only")}>
                {group.label}
              </p>
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(item.href, pathname)} rail={rail} />
              ))}
            </div>
          ))}
        </nav>

        <div className={cn("flex shrink-0 flex-col gap-1 border-t border-sidebar-border p-3", rail && "md:items-center")}>
          <ThemeToggle rail={rail} />
          <LogoutButton rail={rail} />
          <Tooltip side="right" content={collapsed ? "Expand the sidebar to show labels" : "Collapse the sidebar to icons only"}>
            <button
              type="button"
              onClick={toggleCollapsed}
              className={cn(sidebarItemClass, "hidden md:flex", rail && "justify-center px-0")}
            >
              {collapsed ? <ExpandIcon className="size-[18px]" /> : <CollapseIcon className="size-[18px]" />}
              <span className={cn(rail && "sr-only")}>{collapsed ? "Expand" : "Collapse"}</span>
            </button>
          </Tooltip>
        </div>
      </aside>
    </>
  );
}

function NavLink({ item, active, rail }: { item: NavItem; active: boolean; rail: boolean }) {
  const Icon = item.icon;
  return (
    <Tooltip
      side="right"
      content={
        rail ? (
          <>
            <span className="block font-semibold">{item.label}</span>
            {item.description}
          </>
        ) : (
          item.description
        )
      }
    >
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          sidebarItemClass,
          active && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent",
          rail && "md:justify-center md:px-0",
        )}
      >
        {active && <span className="absolute left-0 h-5 w-1 rounded-full bg-highlight" aria-hidden />}
        <Icon className={cn("size-[18px] shrink-0", active && "text-sidebar-primary")} />
        <span className={cn(rail && "md:sr-only")}>{item.label}</span>
      </Link>
    </Tooltip>
  );
}
