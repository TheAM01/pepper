"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOutIcon, SpinnerIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import { sidebarItemClass } from "./nav";

export function LogoutButton({ rail }: { rail: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const logout = async () => {
    setPending(true);
    try {
      await api.post("/api/auth/logout");
      router.replace("/login");
      router.refresh();
    } catch {
      setPending(false);
    }
  };
  const Icon = pending ? SpinnerIcon : LogOutIcon;
  return (
    <Tooltip side="right" content="Sign out of Pepper on this browser">
      <button type="button" onClick={logout} disabled={pending} aria-busy={pending || undefined} className={cn(sidebarItemClass, rail && "md:justify-center md:px-0")}>
        <Icon className={cn("size-[18px] shrink-0", pending && "animate-spin")} />
        <span className={cn(rail && "md:sr-only")}>Sign out</span>
      </button>
    </Tooltip>
  );
}
