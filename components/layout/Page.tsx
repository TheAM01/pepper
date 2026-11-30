"use client";

import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/Button";
import { MenuIcon } from "@/components/ui/icons";
import { cn } from "@/lib/client/cn";
import { ClockBar } from "./ClockBar";
import { useSidebar } from "./SidebarContext";

type PageHeaderProps = { title: string; description?: string; children?: ReactNode };

/** Sticky, blurred page header: menu (mobile) · title · actions · clock. */
export function PageHeader({ title, description, children }: PageHeaderProps) {
  const { setMobileOpen } = useSidebar();
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-full max-w-[1600px] items-center gap-3 px-4 md:px-8">
        <IconButton label="Open menu" tooltip="Open navigation" tooltipSide="bottom" onClick={() => setMobileOpen(true)} className="-ml-2 md:hidden">
          <MenuIcon />
        </IconButton>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-lg font-semibold tracking-tight md:text-xl">{title}</h1>
          {description && <p className="hidden truncate text-xs text-muted-foreground sm:block">{description}</p>}
        </div>
        {children}
        <ClockBar />
      </div>
    </header>
  );
}

const WIDTHS = { wide: "max-w-[1600px]", default: "max-w-6xl", narrow: "max-w-3xl" } as const;

export function PageBody({ width = "default", className, children }: { width?: keyof typeof WIDTHS; className?: string; children: ReactNode }) {
  return <main className={cn("mx-auto w-full flex-1 animate-fade-in px-4 py-6 md:px-8", WIDTHS[width], className)}>{children}</main>;
}
